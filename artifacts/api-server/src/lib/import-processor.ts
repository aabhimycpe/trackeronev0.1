import { eq, and } from "drizzle-orm";
import {
  db,
  importJobsTable,
  importJobRowsTable,
  featuresTable,
  customColumnsTable,
  featureCustomValuesTable,
} from "@workspace/db";
import { logger } from "./logger";

export const CUSTOM_PREFIX = "custom:";

// URL- and key-safe identifier for a custom column derived from its header/label.
export function slugColumn(raw: string): string {
  return (raw ?? "")
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function slugify(...parts: string[]): string {
  return parts.map((s) => slugColumn(s)).join("::");
}

// Canonical status set. Known spreadsheet values are normalized; anything else
// is preserved (trimmed) so no information is lost, and an empty cell defaults
// to "Not Started".
export function normalizeStatus(raw: string): string {
  const s = (raw ?? "").toString().toLowerCase().trim();
  if (!s) return "Not Started";
  if (["completed", "complete", "done", "built", "shipped", "live"].includes(s))
    return "Completed";
  if (["in progress", "in_progress", "wip", "ongoing", "started", "doing"].includes(s))
    return "In Progress";
  if (
    ["not started", "not_started", "not built", "todo", "to do", "backlog", "planned"].includes(s)
  )
    return "Not Started";
  if (["blocked", "on hold", "hold", "paused"].includes(s)) return "Blocked";
  if (["n/a", "na", "not applicable"].includes(s)) return "N/A";
  return (raw ?? "").toString().trim();
}

export function normalizePhase(raw: string): string {
  const s = (raw ?? "").toString().trim();
  const lower = s.toLowerCase();
  const m = lower.match(/^phase\s*(\d+)$/);
  if (m) return `Phase ${m[1]}`;
  if (/^\d+$/.test(s)) return `Phase ${s}`;
  if (lower === "tbd") return "TBD";
  if (lower === "n/a" || lower === "na") return "N/A";
  return s || "TBD";
}

interface MappingColumn {
  sourceIndex: number;
  targetField: string | null;
  customLabel?: string | null;
}
interface ColumnMapping {
  columns: MappingColumn[];
}
interface RawData {
  headers: string[];
  rows: (string | null)[][];
}

// Any drizzle executor: the top-level `db`, an outer transaction, or a savepoint.
type Executor = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function processImportJob(jobId: number): Promise<void> {
  const [job] = await db
    .select()
    .from(importJobsTable)
    .where(eq(importJobsTable.id, jobId));
  if (!job) return;

  // These run outside the data transaction so progress is visible to pollers
  // while the import is in flight (the transaction's own writes stay invisible
  // until commit).
  await db
    .update(importJobsTable)
    .set({ status: "processing", inserted: 0, updated: 0, skipped: 0, errorsCount: 0 })
    .where(eq(importJobsTable.id, jobId));
  await db.delete(importJobRowsTable).where(eq(importJobRowsTable.jobId, jobId));

  const trackerId = job.trackerId;
  const mapping = (job.columnMapping ?? { columns: [] }) as ColumnMapping;
  const raw = (job.rawData ?? { headers: [], rows: [] }) as RawData;
  const rows = raw.rows ?? [];

  const targetIndex = new Map<string, number>();
  for (const col of mapping.columns) {
    if (col.targetField) targetIndex.set(col.targetField, col.sourceIndex);
  }
  const get = (row: (string | null)[], target: string): string => {
    const idx = targetIndex.get(target);
    if (idx === undefined) return "";
    return (row[idx] ?? "").toString().trim();
  };

  // Custom columns: any mapped target prefixed with "custom:". The part after
  // the prefix is the stable, URL-safe column key; customLabel is the display
  // name. Register them up-front so empty-valued imports still create the column.
  const customColumns = mapping.columns
    .filter((c) => c.targetField?.startsWith(CUSTOM_PREFIX))
    .map((c, i) => {
      const name = (c.targetField as string).slice(CUSTOM_PREFIX.length);
      const label = (c.customLabel ?? "").toString().trim() || name;
      return { target: c.targetField as string, name, label, sortOrder: i };
    })
    .filter((c) => c.name.length > 0);

  for (const cc of customColumns) {
    await db
      .insert(customColumnsTable)
      .values({ trackerId, name: cc.name, label: cc.label, sortOrder: cc.sortOrder })
      .onConflictDoUpdate({
        target: [customColumnsTable.trackerId, customColumnsTable.name],
        set: { label: cc.label, sortOrder: cc.sortOrder },
      });
  }

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let errors = 0;

  const publishProgress = async () => {
    await db
      .update(importJobsTable)
      .set({ inserted, updated, skipped, errorsCount: errors })
      .where(eq(importJobsTable.id, jobId));
  };

  interface FeatureFields {
    category: string;
    module: string;
    feature: string;
    description: string;
    phase: string;
    priority: string;
    owner: string;
    status: string;
    release: string;
    notes: string;
    sortOrder: number;
    sourceRowKey: string;
  }

  // Upsert one row's data using the given executor (a per-row savepoint).
  const upsertRow = async (
    tx: Executor,
    fields: FeatureFields,
    row: (string | null)[]
  ): Promise<"inserted" | "updated"> => {
    const existingFeature = await tx
      .select()
      .from(featuresTable)
      .where(
        and(
          eq(featuresTable.trackerId, trackerId),
          eq(featuresTable.sourceRowKey, fields.sourceRowKey)
        )
      )
      .limit(1);

    const values = {
      category: fields.category,
      module: fields.module,
      feature: fields.feature,
      description: fields.description || null,
      phase: fields.phase,
      priority: fields.priority || null,
      owner: fields.owner || null,
      status: fields.status,
      release: fields.release || null,
      notes: fields.notes || null,
      sortOrder: fields.sortOrder,
    };

    let featureId: number;
    let action: "inserted" | "updated";
    if (existingFeature.length > 0) {
      featureId = existingFeature[0].id;
      await tx.update(featuresTable).set(values).where(eq(featuresTable.id, featureId));
      action = "updated";
    } else {
      const [ins] = await tx
        .insert(featuresTable)
        .values({ ...values, trackerId, sourceRowKey: fields.sourceRowKey })
        .returning();
      featureId = ins.id;
      action = "inserted";
    }

    // Upsert custom column values (only when a value is present, so re-imports
    // don't wipe existing custom data).
    for (const cc of customColumns) {
      const value = get(row, cc.target);
      if (!value) continue;
      await tx
        .insert(featureCustomValuesTable)
        .values({ featureId, columnName: cc.name, value })
        .onConflictDoUpdate({
          target: [
            featureCustomValuesTable.featureId,
            featureCustomValuesTable.columnName,
          ],
          set: { value },
        });
    }

    return action;
  };

  try {
    // The entire import is atomic: either every good row commits together, or
    // nothing does. Each row runs in its own savepoint so a single bad row is
    // rolled back and recorded as an error without aborting the whole import.
    await db.transaction(async (tx) => {
      let lastCategory = "";
      let lastModule = "";

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];

        // Carry forward Category/Module across rows where merged cells leave
        // them blank.
        const rawCategory = get(row, "category");
        const rawModule = get(row, "module");
        if (rawCategory) lastCategory = rawCategory;
        if (rawModule) lastModule = rawModule;

        const category = lastCategory;
        const module = lastModule;
        const feature = get(row, "feature");

        let action: "inserted" | "updated" | "skipped" | "error";
        let errorMessage: string | null = null;

        if (!feature) {
          action = "skipped";
          skipped++;
        } else {
          const fields: FeatureFields = {
            category,
            module,
            feature,
            description: get(row, "description"),
            phase: normalizePhase(get(row, "phase")),
            priority: get(row, "priority"),
            owner: get(row, "owner"),
            status: normalizeStatus(get(row, "status")),
            release: get(row, "release"),
            notes: get(row, "notes"),
            sortOrder: i,
            sourceRowKey: slugify(category, module, feature),
          };
          try {
            action = await tx.transaction((sp) => upsertRow(sp, fields, row));
            if (action === "inserted") inserted++;
            else updated++;
          } catch (err) {
            action = "error";
            errors++;
            errorMessage = err instanceof Error ? err.message : String(err);
          }
        }

        await tx
          .insert(importJobRowsTable)
          .values({ jobId, rowIndex: i, action, errorMessage });

        if ((i + 1) % 10 === 0) await publishProgress();
      }
    });

    await db
      .update(importJobsTable)
      .set({
        status: "completed",
        inserted,
        updated,
        skipped,
        errorsCount: errors,
        completedAt: new Date(),
      })
      .where(eq(importJobsTable.id, jobId));
  } catch (err) {
    logger.error({ err }, "Import job failed");
    const message = err instanceof Error ? err.message : String(err);
    // The transaction rolled back, so no rows were written: reset counts.
    await db
      .update(importJobsTable)
      .set({
        status: "failed",
        errorMessage: message,
        inserted: 0,
        updated: 0,
        skipped: 0,
        errorsCount: 0,
        completedAt: new Date(),
      })
      .where(eq(importJobsTable.id, jobId));
  }
}

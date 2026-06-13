import { Router, type IRouter } from "express";
import XLSX from "xlsx";
import { inArray, asc, eq } from "drizzle-orm";
import {
  db,
  featuresTable,
  customColumnsTable,
  featureCustomValuesTable,
  trackersTable,
} from "@workspace/db";
import { ExportFeaturesQueryParams } from "@workspace/api-zod";
import { resolveScope, featureScopeCondition } from "./scope";

const router: IRouter = Router();

router.get("/exports/features.xlsx", async (req, res): Promise<void> => {
  const parsed = ExportFeaturesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { scope, error } = resolveScope(parsed.data.trackerId, parsed.data.productId);
  if (!scope) {
    res.status(400).json({ error });
    return;
  }

  // The combined product-wide export mixes trackers, so it adds a Tracker
  // column and omits tracker-specific custom columns.
  const isProductWide = scope.kind === "product";

  const features = await db
    .select()
    .from(featuresTable)
    .where(featureScopeCondition(scope))
    .orderBy(asc(featuresTable.trackerId), asc(featuresTable.sortOrder), asc(featuresTable.id));

  const customColumns = isProductWide
    ? []
    : await db
        .select()
        .from(customColumnsTable)
        .where(eq(customColumnsTable.trackerId, scope.trackerId))
        .orderBy(asc(customColumnsTable.sortOrder), asc(customColumnsTable.id));

  // Resolve tracker names only for the combined export.
  const trackerNameMap = new Map<number, string>();
  if (isProductWide && features.length > 0) {
    const trackerIds = Array.from(new Set(features.map((f) => f.trackerId)));
    const trackers = await db
      .select({ id: trackersTable.id, name: trackersTable.name })
      .from(trackersTable)
      .where(inArray(trackersTable.id, trackerIds));
    for (const t of trackers) trackerNameMap.set(t.id, t.name);
  }

  const featureIds = features.map((f) => f.id);
  const customMap = new Map<number, Map<string, string>>();
  if (featureIds.length > 0 && customColumns.length > 0) {
    const customValues = await db
      .select()
      .from(featureCustomValuesTable)
      .where(inArray(featureCustomValuesTable.featureId, featureIds));
    for (const cv of customValues) {
      if (cv.value == null) continue;
      const inner = customMap.get(cv.featureId) ?? new Map<string, string>();
      inner.set(cv.columnName, cv.value);
      customMap.set(cv.featureId, inner);
    }
  }

  const header = [
    ...(isProductWide ? ["Tracker"] : []),
    "Category",
    "Module",
    "Feature",
    "Description",
    "Phase",
    "Priority",
    "Owner",
    "Status",
    "Release",
    "Notes",
    ...customColumns.map((c) => c.label),
  ];

  const aoa: (string | null)[][] = [header];
  for (const f of features) {
    const customInner = customMap.get(f.id);
    const customCells = customColumns.map((c) => customInner?.get(c.name) ?? "");
    aoa.push([
      ...(isProductWide ? [trackerNameMap.get(f.trackerId) ?? ""] : []),
      f.category,
      f.module,
      f.feature,
      f.description ?? "",
      f.phase,
      f.priority ?? "",
      f.owner ?? "",
      f.status,
      f.release ?? "",
      f.notes ?? "",
      ...customCells,
    ]);
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Requirements Tracker");
  const buf: Buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader("Content-Disposition", 'attachment; filename="trackerone-features.xlsx"');
  res.send(buf);
});

export default router;

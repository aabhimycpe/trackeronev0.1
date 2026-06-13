import * as XLSX from "xlsx";
import path from "path";
import { fileURLToPath } from "url";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { eq, and } from "drizzle-orm";
import {
  modulesTable,
  subModulesTable,
  productsTable,
  featuresTable,
  featureStatusesTable,
} from "../lib/db/src/schema/index.js";

const { Pool } = pg;

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

const PRODUCTS = [
  { code: "pro", name: "Assure Pro" },
  { code: "flow", name: "Assure Flow" },
  { code: "books", name: "Assure Books" },
  { code: "client_portal", name: "Client Portal" },
  { code: "mobile_app", name: "Mobile App" },
  { code: "tax", name: "Tax" },
];

const PRODUCT_CODES = ["pro", "flow", "books", "client_portal", "mobile_app", "tax"];

function slugify(...parts: string[]): string {
  return parts
    .map((s) =>
      (s ?? "")
        .toString()
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
    )
    .join("::");
}

function normalizeStatus(raw: string): "built" | "not_built" | "in_progress" | "tbd" | "na" {
  const s = (raw ?? "").toString().toLowerCase().trim();
  if (s === "built") return "built";
  if (s === "not built" || s === "not_built") return "not_built";
  if (s === "in progress" || s === "in_progress") return "in_progress";
  if (s === "tbd") return "tbd";
  if (s === "n/a" || s === "na") return "na";
  return "not_built";
}

function normalizePhase(raw: string): string {
  const s = (raw ?? "").toString().trim();
  const lower = s.toLowerCase();
  if (lower === "phase 0" || s === "0") return "Phase 0";
  if (lower === "phase 1" || s === "1") return "Phase 1";
  if (lower === "phase 2" || s === "2") return "Phase 2";
  if (lower === "tbd") return "TBD";
  if (lower === "n/a" || lower === "na") return "N/A";
  return s || "TBD";
}

function toTimelinePhase(phase: string): "phase_0" | "phase_1" | "phase_2" | "tbd" | "na" {
  switch (phase) {
    case "Phase 0": return "phase_0";
    case "Phase 1": return "phase_1";
    case "Phase 2": return "phase_2";
    case "N/A":     return "na";
    default:        return "tbd";
  }
}

async function main() {
  console.log("Starting seed (idempotent)...");

  const xlsxPath = path.resolve(
    __dirname,
    "../attached_assets/02._AssureOne_AI_1780929575914.xlsx"
  );
  const workbook = XLSX.readFile(xlsxPath);

  const sheetName =
    workbook.SheetNames.find(
      (n) => n.toLowerCase().includes("feature") || n.toLowerCase().includes("matrix")
    ) ?? workbook.SheetNames[0];

  console.log(`Using sheet: ${sheetName}`);
  const sheet = workbook.Sheets[sheetName];
  const rows: string[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false });
  const dataRows = rows.slice(1).filter((row) => row && row.length > 0 && row[0]);
  console.log(`Found ${dataRows.length} data rows`);

  // Upsert products (idempotent by code)
  for (const product of PRODUCTS) {
    await db
      .insert(productsTable)
      .values(product)
      .onConflictDoNothing({ target: productsTable.code });
  }
  const allProducts = await db.select().from(productsTable);
  const productMap = new Map(allProducts.map((p) => [p.code, p.id]));

  const moduleCache = new Map<string, number>();
  const subModuleCache = new Map<string, number>();
  const moduleOrder = new Map<string, number>();
  const subModuleOrder = new Map<string, number>();

  let inserted = 0;
  let skipped = 0;

  for (let rowIdx = 0; rowIdx < dataRows.length; rowIdx++) {
    const row = dataRows[rowIdx];
    const moduleName = (row[0] ?? "").toString().trim();
    const subModuleName = (row[1] ?? "").toString().trim();
    const featureName = (row[2] ?? "").toString().trim();
    const subFeatureName = (row[3] ?? "").toString().trim();
    const description = (row[4] ?? "").toString().trim();
    const rawPhase = (row[5] ?? "").toString().trim();
    const statusValues = PRODUCT_CODES.map((_, i) => (row[6 + i] ?? "").toString().trim());

    if (!moduleName || !featureName) continue;

    const sourceRowKey = slugify(moduleName, subModuleName, featureName, subFeatureName);
    const phase = normalizePhase(rawPhase);
    const timelinePhase = toTimelinePhase(phase);

    // Upsert module with sort order and code
    let moduleId = moduleCache.get(moduleName);
    if (!moduleId) {
      if (!moduleOrder.has(moduleName)) {
        moduleOrder.set(moduleName, moduleOrder.size);
      }
      const sortOrder = moduleOrder.get(moduleName)!;
      const code = slugify(moduleName);

      const existing = await db
        .select()
        .from(modulesTable)
        .where(eq(modulesTable.name, moduleName))
        .limit(1);
      if (existing.length > 0) {
        moduleId = existing[0].id;
        // Update code/sortOrder if not set
        if (!existing[0].code) {
          await db
            .update(modulesTable)
            .set({ code, sortOrder })
            .where(eq(modulesTable.id, moduleId));
        }
      } else {
        const [ins] = await db
          .insert(modulesTable)
          .values({ name: moduleName, code, sortOrder })
          .returning();
        moduleId = ins.id;
      }
      moduleCache.set(moduleName, moduleId);
    }

    // Upsert sub-module with sort order
    const smName = subModuleName || moduleName;
    const smKey = `${moduleId}::${smName}`;
    let subModuleId = subModuleCache.get(smKey);
    if (!subModuleId) {
      if (!subModuleOrder.has(smKey)) {
        subModuleOrder.set(smKey, subModuleOrder.size);
      }
      const sortOrder = subModuleOrder.get(smKey)!;

      const existing = await db
        .select()
        .from(subModulesTable)
        .where(and(eq(subModulesTable.name, smName), eq(subModulesTable.moduleId, moduleId)))
        .limit(1);
      if (existing.length > 0) {
        subModuleId = existing[0].id;
      } else {
        const [ins] = await db
          .insert(subModulesTable)
          .values({ name: smName, moduleId, sortOrder })
          .returning();
        subModuleId = ins.id;
      }
      subModuleCache.set(smKey, subModuleId);
    }

    // Transaction: upsert feature + statuses atomically
    await db.transaction(async (tx) => {
      const [feature] = await tx
        .insert(featuresTable)
        .values({
          moduleId,
          subModuleId,
          featureName,
          subFeatureName: subFeatureName || null,
          description: description || null,
          phase,
          timelinePhase,
          sortOrder: rowIdx,
          sourceRowKey,
        })
        .onConflictDoNothing({ target: featuresTable.sourceRowKey })
        .returning();

      if (!feature) {
        skipped++;
        return;
      }

      for (let i = 0; i < PRODUCT_CODES.length; i++) {
        const productId = productMap.get(PRODUCT_CODES[i]);
        if (!productId) continue;
        await tx
          .insert(featureStatusesTable)
          .values({ featureId: feature.id, productId, status: normalizeStatus(statusValues[i]) })
          .onConflictDoNothing();
      }

      inserted++;
      if (inserted % 50 === 0) console.log(`  Seeded ${inserted} features...`);
    });
  }

  console.log(`\nSeed complete: ${inserted} inserted, ${skipped} skipped (already exist).`);
  await pool.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

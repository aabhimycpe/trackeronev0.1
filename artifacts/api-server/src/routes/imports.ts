import { Router, type IRouter } from "express";
import multer from "multer";
import XLSX from "xlsx";
import { eq, and, desc } from "drizzle-orm";
import { db, importJobsTable } from "@workspace/db";
import type { ImportJobRow } from "@workspace/db";
import {
  CommitImportBody,
  CommitImportQueryParams,
  GetImportJobQueryParams,
  PreviewImportQueryParams,
  ListImportJobsQueryParams,
} from "@workspace/api-zod";
import { mapColumns, slugColumn, CUSTOM_PREFIX, CORE_TARGETS } from "../lib/column-mapper";
import { processImportJob } from "../lib/import-processor";

const router: IRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function serializeJob(job: ImportJobRow) {
  return {
    id: job.id,
    filename: job.filename,
    status: job.status,
    totalRows: job.totalRows,
    inserted: job.inserted,
    updated: job.updated,
    skipped: job.skipped,
    errorsCount: job.errorsCount,
    errorMessage: job.errorMessage ?? null,
    createdAt: job.createdAt.toISOString(),
    completedAt: job.completedAt ? job.completedAt.toISOString() : null,
  };
}

function parseJobId(raw: string | string[]): number {
  const s = Array.isArray(raw) ? raw[0] : raw;
  return parseInt(s, 10);
}

router.post("/imports/preview", upload.single("file"), async (req, res): Promise<void> => {
  const scope = PreviewImportQueryParams.safeParse(req.query);
  if (!scope.success) {
    res.status(400).json({ error: scope.error.message });
    return;
  }
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  let workbook: XLSX.WorkBook;
  try {
    workbook = XLSX.read(req.file.buffer, { type: "buffer" });
  } catch {
    res.status(400).json({ error: "Could not read spreadsheet file" });
    return;
  }

  const sheetName =
    workbook.SheetNames.find(
      (n) => n.toLowerCase().includes("feature") || n.toLowerCase().includes("matrix")
    ) ?? workbook.SheetNames[0];
  if (!sheetName) {
    res.status(400).json({ error: "Spreadsheet has no sheets" });
    return;
  }

  const sheet = workbook.Sheets[sheetName];
  const allRows = XLSX.utils.sheet_to_json<(string | null)[]>(sheet, {
    header: 1,
    raw: false,
    defval: "",
  });
  if (allRows.length === 0) {
    res.status(400).json({ error: "Sheet is empty" });
    return;
  }

  const headers = (allRows[0] ?? []).map((h) => (h ?? "").toString());
  const dataRows = allRows
    .slice(1)
    .filter((r) => Array.isArray(r) && r.some((c) => (c ?? "").toString().trim() !== ""));

  const mapping = mapColumns(headers);

  const [job] = await db
    .insert(importJobsTable)
    .values({
      productId: scope.data.productId,
      trackerId: scope.data.trackerId,
      filename: req.file.originalname,
      status: "pending_review",
      totalRows: dataRows.length,
      columnMapping: mapping,
      rawData: { headers, rows: dataRows },
      createdBy: req.user?.id ?? null,
    })
    .returning();

  res.json({
    jobId: job.id,
    filename: job.filename,
    totalRows: dataRows.length,
    headers,
    sampleRows: dataRows.slice(0, 10),
    mapping,
  });
});

router.post("/imports/:jobId/commit", async (req, res): Promise<void> => {
  const jobId = parseJobId(req.params.jobId);
  if (Number.isNaN(jobId)) {
    res.status(400).json({ error: "Invalid job id" });
    return;
  }

  const query = CommitImportQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const body = CommitImportBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [job] = await db
    .select()
    .from(importJobsTable)
    .where(
      and(
        eq(importJobsTable.id, jobId),
        eq(importJobsTable.productId, query.data.productId)
      )
    );
  if (!job) {
    res.status(404).json({ error: "Import job not found" });
    return;
  }
  if (job.status === "processing") {
    res.status(409).json({ error: "Import already processing" });
    return;
  }

  // Validate the submitted mapping against the allowed target fields. The
  // mapper guarantees one-to-one assignment, but the commit body is
  // client-supplied, so re-check here to protect data integrity.
  const allowedTargets = new Set<string>(CORE_TARGETS);
  const seen = new Set<string>();
  for (const col of body.data.mapping.columns) {
    const target = col.targetField;
    if (target == null) continue;
    // Custom columns are user-defined ad-hoc attributes keyed as
    // "custom:<slug>". The key must be a non-empty, normalized slug so it stays
    // stable and URL/key-safe across the import, API, export and frontend.
    if (target.startsWith(CUSTOM_PREFIX)) {
      const key = target.slice(CUSTOM_PREFIX.length);
      if (key.length === 0) {
        res.status(400).json({ error: "Custom column is missing a name" });
        return;
      }
      if (key !== slugColumn(key)) {
        res
          .status(400)
          .json({ error: `Invalid custom column key: ${target}` });
        return;
      }
    } else if (!allowedTargets.has(target)) {
      res.status(400).json({ error: `Unknown target field: ${target}` });
      return;
    }
    if (seen.has(target)) {
      res.status(400).json({ error: `Duplicate target field: ${target}` });
      return;
    }
    seen.add(target);
  }
  if (!seen.has("module") || !seen.has("feature")) {
    res
      .status(400)
      .json({ error: "Mapping must include both a Module and a Feature column" });
    return;
  }

  await db
    .update(importJobsTable)
    .set({ columnMapping: body.data.mapping, status: "processing", errorMessage: null })
    .where(eq(importJobsTable.id, jobId));

  // Run the import in the background; the client polls GET /imports/:jobId.
  void processImportJob(jobId);

  const [updated] = await db
    .select()
    .from(importJobsTable)
    .where(eq(importJobsTable.id, jobId));

  res.status(202).json(serializeJob(updated));
});

router.get("/imports/:jobId", async (req, res): Promise<void> => {
  const jobId = parseJobId(req.params.jobId);
  if (Number.isNaN(jobId)) {
    res.status(400).json({ error: "Invalid job id" });
    return;
  }

  const query = GetImportJobQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const [job] = await db
    .select()
    .from(importJobsTable)
    .where(
      and(
        eq(importJobsTable.id, jobId),
        eq(importJobsTable.productId, query.data.productId)
      )
    );
  if (!job) {
    res.status(404).json({ error: "Import job not found" });
    return;
  }

  res.json(serializeJob(job));
});

router.get("/imports", async (req, res): Promise<void> => {
  const parsed = ListImportJobsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const jobs = await db
    .select()
    .from(importJobsTable)
    .where(eq(importJobsTable.productId, parsed.data.productId))
    .orderBy(desc(importJobsTable.createdAt))
    .limit(50);

  res.json(jobs.map(serializeJob));
});

export default router;

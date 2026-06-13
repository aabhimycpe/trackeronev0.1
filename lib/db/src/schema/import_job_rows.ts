import { pgTable, serial, text, integer, pgEnum, index } from "drizzle-orm/pg-core";
import { importJobsTable } from "./import_jobs";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const importRowActionEnum = pgEnum("import_row_action", [
  "inserted",
  "updated",
  "skipped",
  "error",
]);

export const importJobRowsTable = pgTable(
  "import_job_rows",
  {
    id: serial("id").primaryKey(),
    jobId: integer("job_id")
      .notNull()
      .references(() => importJobsTable.id, { onDelete: "cascade" }),
    rowIndex: integer("row_index").notNull(),
    action: importRowActionEnum("action").notNull(),
    errorMessage: text("error_message"),
  },
  (table) => [index("import_job_rows_job_idx").on(table.jobId)]
);

export const insertImportJobRowSchema = createInsertSchema(importJobRowsTable).omit({ id: true });
export type InsertImportJobRow = z.infer<typeof insertImportJobRowSchema>;
export type ImportJobRowRecord = typeof importJobRowsTable.$inferSelect;

import { pgTable, serial, text, integer, timestamp, jsonb, pgEnum, index } from "drizzle-orm/pg-core";
import { appUsersTable } from "./app_users";
import { productsTable } from "./products";
import { trackersTable } from "./trackers";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const importJobStatusEnum = pgEnum("import_job_status", [
  "pending_review",
  "processing",
  "completed",
  "failed",
]);

export const importJobsTable = pgTable(
  "import_jobs",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => productsTable.id, { onDelete: "cascade" }),
    trackerId: integer("tracker_id")
      .notNull()
      .references(() => trackersTable.id, { onDelete: "cascade" }),
    filename: text("filename").notNull(),
    status: importJobStatusEnum("status").notNull().default("pending_review"),
    totalRows: integer("total_rows").notNull().default(0),
    inserted: integer("inserted").notNull().default(0),
    updated: integer("updated").notNull().default(0),
    skipped: integer("skipped").notNull().default(0),
    errorsCount: integer("errors_count").notNull().default(0),
    columnMapping: jsonb("column_mapping"),
    rawData: jsonb("raw_data"),
    errorMessage: text("error_message"),
    createdBy: integer("created_by").references(() => appUsersTable.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [index("import_jobs_status_idx").on(table.status)]
);

export const insertImportJobSchema = createInsertSchema(importJobsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertImportJob = z.infer<typeof insertImportJobSchema>;
export type ImportJobRow = typeof importJobsTable.$inferSelect;

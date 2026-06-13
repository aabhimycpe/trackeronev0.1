import { pgTable, serial, text, integer, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { trackersTable } from "./trackers";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const featuresTable = pgTable(
  "features",
  {
    id: serial("id").primaryKey(),
    trackerId: integer("tracker_id")
      .notNull()
      .references(() => trackersTable.id, { onDelete: "cascade" }),
    category: text("category").notNull().default(""),
    module: text("module").notNull().default(""),
    feature: text("feature").notNull(),
    description: text("description"),
    phase: text("phase").notNull().default("TBD"),
    priority: text("priority"),
    owner: text("owner"),
    status: text("status").notNull().default("Not Started"),
    release: text("release"),
    notes: text("notes"),
    sortOrder: integer("sort_order").notNull().default(0),
    sourceRowKey: text("source_row_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("features_tracker_source_row_key_idx").on(
      table.trackerId,
      table.sourceRowKey
    ),
    index("features_tracker_idx").on(table.trackerId),
    index("features_category_idx").on(table.category),
    index("features_phase_idx").on(table.phase),
    index("features_status_idx").on(table.status),
  ]
);

export const insertFeatureSchema = createInsertSchema(featuresTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertFeature = z.infer<typeof insertFeatureSchema>;
export type Feature = typeof featuresTable.$inferSelect;

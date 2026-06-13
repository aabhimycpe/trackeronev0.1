import { pgTable, serial, text, integer, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";
import { trackersTable } from "./trackers";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const customColumnsTable = pgTable(
  "custom_columns",
  {
    id: serial("id").primaryKey(),
    trackerId: integer("tracker_id")
      .notNull()
      .references(() => trackersTable.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    label: text("label").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("custom_columns_tracker_name_idx").on(table.trackerId, table.name),
    index("custom_columns_tracker_idx").on(table.trackerId),
  ]
);

export const insertCustomColumnSchema = createInsertSchema(customColumnsTable).omit({
  id: true,
  createdAt: true,
});
export type InsertCustomColumn = z.infer<typeof insertCustomColumnSchema>;
export type CustomColumn = typeof customColumnsTable.$inferSelect;

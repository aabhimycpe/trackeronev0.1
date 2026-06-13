import { pgTable, serial, text, integer, uniqueIndex, index } from "drizzle-orm/pg-core";
import { featuresTable } from "./features";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const featureCustomValuesTable = pgTable(
  "feature_custom_values",
  {
    id: serial("id").primaryKey(),
    featureId: integer("feature_id")
      .notNull()
      .references(() => featuresTable.id, { onDelete: "cascade" }),
    columnName: text("column_name").notNull(),
    value: text("value"),
  },
  (table) => [
    uniqueIndex("feature_custom_values_feature_column_idx").on(
      table.featureId,
      table.columnName
    ),
    index("feature_custom_values_column_idx").on(table.columnName),
  ]
);

export const insertFeatureCustomValueSchema = createInsertSchema(
  featureCustomValuesTable
).omit({ id: true });
export type InsertFeatureCustomValue = z.infer<typeof insertFeatureCustomValueSchema>;
export type FeatureCustomValue = typeof featureCustomValuesTable.$inferSelect;

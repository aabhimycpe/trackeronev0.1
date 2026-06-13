import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { productsTable } from "./products";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const trackersTable = pgTable(
  "trackers",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => productsTable.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("trackers_product_slug_idx").on(table.productId, table.slug),
    index("trackers_product_idx").on(table.productId),
  ]
);

export const insertTrackerSchema = createInsertSchema(trackersTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertTracker = z.infer<typeof insertTrackerSchema>;
export type Tracker = typeof trackersTable.$inferSelect;

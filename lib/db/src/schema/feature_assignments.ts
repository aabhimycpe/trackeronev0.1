import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { featuresTable } from "./features";
import { teamMembersTable } from "./team_members";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const featureAssignmentsTable = pgTable("feature_assignments", {
  id: serial("id").primaryKey(),
  featureId: integer("feature_id").notNull().unique().references(() => featuresTable.id, { onDelete: "cascade" }),
  assigneeId: integer("assignee_id").notNull().references(() => teamMembersTable.id, { onDelete: "cascade" }),
  notes: text("notes"),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFeatureAssignmentSchema = createInsertSchema(featureAssignmentsTable).omit({ id: true, assignedAt: true });
export type InsertFeatureAssignment = z.infer<typeof insertFeatureAssignmentSchema>;
export type FeatureAssignment = typeof featureAssignmentsTable.$inferSelect;

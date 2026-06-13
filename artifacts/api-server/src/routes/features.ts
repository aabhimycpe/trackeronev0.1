import { Router, type IRouter } from "express";
import { eq, and, ilike, or, sql, inArray, type SQL } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  featuresTable,
  featureAssignmentsTable,
  teamMembersTable,
  trackersTable,
  customColumnsTable,
  featureCustomValuesTable,
} from "@workspace/db";
import {
  CreateFeatureQueryParams,
  CreateFeatureBody,
  ListFeaturesQueryParams,
  GetFeatureParams,
  GetFeatureQueryParams,
  UpdateFeatureStatusParams,
  UpdateFeatureStatusQueryParams,
  UpdateFeatureStatusBody,
  UpdateFeatureParams,
  UpdateFeatureQueryParams,
  UpdateFeatureBody,
  AssignFeatureParams,
  AssignFeatureQueryParams,
  AssignFeatureBody,
  UnassignFeatureParams,
  UnassignFeatureQueryParams,
  DeleteFeatureParams,
  DeleteFeatureQueryParams,
  BulkDeleteFeaturesQueryParams,
  BulkDeleteFeaturesBody,
  ListCustomColumnsQueryParams,
  DeleteCustomColumnQueryParams,
} from "@workspace/api-zod";
import { requireRole } from "../auth/middleware";
import { resolveScope, featureScopeCondition } from "./scope";

const router: IRouter = Router();

function parseId(raw: string | string[]): number {
  const s = Array.isArray(raw) ? raw[0] : raw;
  return parseInt(s, 10);
}

async function buildFeatureDetails(featureIds: number[]) {
  if (featureIds.length === 0) {
    return {
      assignmentMap: new Map<number, object>(),
      customMap: new Map<number, Record<string, string>>(),
    };
  }

  const customValues = await db
    .select()
    .from(featureCustomValuesTable)
    .where(inArray(featureCustomValuesTable.featureId, featureIds));

  const customMap = new Map<number, Record<string, string>>();
  for (const row of customValues) {
    if (row.value == null) continue;
    const obj = customMap.get(row.featureId) ?? {};
    obj[row.columnName] = row.value;
    customMap.set(row.featureId, obj);
  }

  const assignments = await db
    .select()
    .from(featureAssignmentsTable)
    .innerJoin(teamMembersTable, eq(featureAssignmentsTable.assigneeId, teamMembersTable.id))
    .where(inArray(featureAssignmentsTable.featureId, featureIds));

  const assignmentMap = new Map<number, object>();
  for (const row of assignments) {
    assignmentMap.set(row.feature_assignments.featureId, {
      id: row.feature_assignments.id,
      featureId: row.feature_assignments.featureId,
      assigneeId: row.feature_assignments.assigneeId,
      assigneeName: row.team_members.name,
      assigneeRole: row.team_members.role,
      notes: row.feature_assignments.notes,
      assignedAt: row.feature_assignments.assignedAt.toISOString(),
    });
  }

  return { assignmentMap, customMap };
}

function serializeFeature(
  row: typeof featuresTable.$inferSelect,
  assignment: object | null,
  customValues: Record<string, string>,
  trackerName: string | null = null
) {
  return {
    id: row.id,
    trackerId: row.trackerId,
    trackerName,
    category: row.category,
    module: row.module,
    feature: row.feature,
    description: row.description,
    phase: row.phase,
    priority: row.priority,
    owner: row.owner,
    status: row.status,
    release: row.release,
    notes: row.notes,
    assignment,
    customValues,
  };
}

router.post("/features", async (req, res): Promise<void> => {
  const query = CreateFeatureQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const body = CreateFeatureBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const { trackerId } = query.data;

  // Ensure the scoped tracker exists before inserting (FK would also reject,
  // but we want a clean 404 rather than a 500).
  const tracker = await db
    .select({ id: trackersTable.id })
    .from(trackersTable)
    .where(eq(trackersTable.id, trackerId))
    .limit(1);
  if (tracker.length === 0) {
    res.status(404).json({ error: "Tracker not found" });
    return;
  }

  // Append the new feature at the end of the current sort order.
  const maxRow = await db
    .select({ max: sql<number>`coalesce(max(${featuresTable.sortOrder}), 0)::int` })
    .from(featuresTable)
    .where(eq(featuresTable.trackerId, trackerId));
  const nextSortOrder = (maxRow[0]?.max ?? 0) + 1;

  const [created] = await db
    .insert(featuresTable)
    .values({
      trackerId,
      feature: body.data.feature,
      category: body.data.category ?? undefined,
      module: body.data.module ?? undefined,
      description: body.data.description ?? null,
      phase: body.data.phase ?? undefined,
      priority: body.data.priority ?? null,
      owner: body.data.owner ?? null,
      status: body.data.status ?? undefined,
      release: body.data.release ?? null,
      notes: body.data.notes ?? null,
      sortOrder: nextSortOrder,
    })
    .returning();

  res
    .status(201)
    .json(serializeFeature(created, null, {}));
});

// Permanently delete multiple feature rows in one request. Scoped to a tracker;
// cascades to assignments and custom values like the single delete. Superadmin
// only. Registered before "/features/:id" so the literal path takes precedence.
router.post(
  "/features/bulk-delete",
  requireRole("superadmin"),
  async (req, res): Promise<void> => {
    const query = BulkDeleteFeaturesQueryParams.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ error: query.error.message });
      return;
    }

    const body = BulkDeleteFeaturesBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }

    const { trackerId } = query.data;
    const requestedIds = Array.from(new Set(body.data.ids));

    // Only act on features that actually belong to the scoped tracker.
    const existing = await db
      .select({ id: featuresTable.id })
      .from(featuresTable)
      .where(
        and(
          eq(featuresTable.trackerId, trackerId),
          inArray(featuresTable.id, requestedIds)
        )
      );
    const validIds = existing.map((f) => f.id);

    if (validIds.length === 0) {
      res.json({ deleted: 0 });
      return;
    }

    const deleted = await db.transaction(async (tx) => {
      await tx
        .delete(featureCustomValuesTable)
        .where(inArray(featureCustomValuesTable.featureId, validIds));
      await tx
        .delete(featureAssignmentsTable)
        .where(inArray(featureAssignmentsTable.featureId, validIds));

      return tx
        .delete(featuresTable)
        .where(
          and(
            eq(featuresTable.trackerId, trackerId),
            inArray(featuresTable.id, validIds)
          )
        )
        .returning({ id: featuresTable.id });
    });

    res.json({ deleted: deleted.length });
  }
);

router.get("/features", async (req, res): Promise<void> => {
  const parsed = ListFeaturesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const {
    trackerId,
    productId,
    category,
    module: moduleName,
    phase,
    status,
    assigneeId,
    search,
    page = 1,
    pageSize = 50,
  } = parsed.data;

  const { scope, error } = resolveScope(trackerId, productId);
  if (!scope) {
    res.status(400).json({ error });
    return;
  }

  const conditions: (SQL | undefined)[] = [featureScopeCondition(scope)];

  if (category) conditions.push(eq(featuresTable.category, category));
  if (moduleName) conditions.push(eq(featuresTable.module, moduleName));
  if (phase) conditions.push(eq(featuresTable.phase, phase));
  if (status) conditions.push(eq(featuresTable.status, status));

  if (search) {
    conditions.push(
      or(
        ilike(featuresTable.feature, `%${search}%`),
        ilike(featuresTable.description, `%${search}%`)
      )
    );
  }

  if (assigneeId) {
    const subQ = db
      .select({ featureId: featureAssignmentsTable.featureId })
      .from(featureAssignmentsTable)
      .where(eq(featureAssignmentsTable.assigneeId, assigneeId));
    conditions.push(inArray(featuresTable.id, subQ));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(featuresTable)
    .where(whereClause);

  const total = countResult[0]?.count ?? 0;
  const offset = (page - 1) * pageSize;

  const rows = await db
    .select()
    .from(featuresTable)
    .where(whereClause)
    .orderBy(featuresTable.sortOrder, featuresTable.id)
    .limit(pageSize)
    .offset(offset);

  const featureIds = rows.map((r) => r.id);
  const { assignmentMap, customMap } = await buildFeatureDetails(featureIds);

  // Resolve tracker names so the combined "All trackers" grid can show which
  // tracker each requirement belongs to.
  const trackerIds = Array.from(new Set(rows.map((r) => r.trackerId)));
  const trackerNameMap = new Map<number, string>();
  if (trackerIds.length > 0) {
    const trackers = await db
      .select({ id: trackersTable.id, name: trackersTable.name })
      .from(trackersTable)
      .where(inArray(trackersTable.id, trackerIds));
    for (const t of trackers) trackerNameMap.set(t.id, t.name);
  }

  const data = rows.map((row) =>
    serializeFeature(
      row,
      assignmentMap.get(row.id) ?? null,
      customMap.get(row.id) ?? {},
      trackerNameMap.get(row.trackerId) ?? null
    )
  );

  res.json({ data, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
});

router.get("/features/:id", async (req, res): Promise<void> => {
  const params = GetFeatureParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const query = GetFeatureQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(featuresTable)
    .where(
      and(
        eq(featuresTable.id, params.data.id),
        eq(featuresTable.trackerId, query.data.trackerId)
      )
    )
    .limit(1);

  if (rows.length === 0) {
    res.status(404).json({ error: "Feature not found" });
    return;
  }

  const row = rows[0];
  const { assignmentMap, customMap } = await buildFeatureDetails([row.id]);

  res.json(
    serializeFeature(row, assignmentMap.get(row.id) ?? null, customMap.get(row.id) ?? {})
  );
});

// List registered custom columns for a tracker (auth only — read access for all).
router.get("/custom-columns", async (req, res): Promise<void> => {
  const parsed = ListCustomColumnsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const columns = await db
    .select()
    .from(customColumnsTable)
    .where(eq(customColumnsTable.trackerId, parsed.data.trackerId))
    .orderBy(customColumnsTable.sortOrder, customColumnsTable.id);
  res.json(columns.map((c) => ({ name: c.name, label: c.label })));
});

// Update the single status of a feature.
router.patch("/features/:id/status", async (req, res): Promise<void> => {
  const params = UpdateFeatureStatusParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const query = UpdateFeatureStatusQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const body = UpdateFeatureStatusBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [updated] = await db
    .update(featuresTable)
    .set({ status: body.data.status })
    .where(
      and(
        eq(featuresTable.id, params.data.id),
        eq(featuresTable.trackerId, query.data.trackerId)
      )
    )
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Feature not found" });
    return;
  }

  res.json({
    id: updated.id,
    status: updated.status,
    updatedAt: updated.updatedAt.toISOString(),
  });
});

router.patch("/features/:id", async (req, res): Promise<void> => {
  const params = UpdateFeatureParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const query = UpdateFeatureQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const body = UpdateFeatureBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Partial<typeof featuresTable.$inferInsert> = {};
  if (body.data.description !== undefined) updates.description = body.data.description;
  if (body.data.priority !== undefined) updates.priority = body.data.priority;
  if (body.data.phase !== undefined) updates.phase = body.data.phase;
  if (body.data.release !== undefined) updates.release = body.data.release;
  if (body.data.notes !== undefined) updates.notes = body.data.notes;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No editable fields provided" });
    return;
  }

  const [updated] = await db
    .update(featuresTable)
    .set(updates)
    .where(
      and(
        eq(featuresTable.id, params.data.id),
        eq(featuresTable.trackerId, query.data.trackerId)
      )
    )
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Feature not found" });
    return;
  }

  const { assignmentMap, customMap } = await buildFeatureDetails([updated.id]);
  res.json(
    serializeFeature(
      updated,
      assignmentMap.get(updated.id) ?? null,
      customMap.get(updated.id) ?? {}
    )
  );
});

router.post("/features/:id/assignment", async (req, res): Promise<void> => {
  const params = AssignFeatureParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const query = AssignFeatureQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const body = AssignFeatureBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const feature = await db
    .select({ id: featuresTable.id, productId: trackersTable.productId })
    .from(featuresTable)
    .innerJoin(trackersTable, eq(featuresTable.trackerId, trackersTable.id))
    .where(
      and(
        eq(featuresTable.id, params.data.id),
        eq(featuresTable.trackerId, query.data.trackerId)
      )
    )
    .limit(1);
  if (feature.length === 0) {
    res.status(404).json({ error: "Feature not found" });
    return;
  }

  const assignee = await db
    .select()
    .from(teamMembersTable)
    .where(eq(teamMembersTable.id, body.data.assigneeId))
    .limit(1);
  if (assignee.length === 0) {
    res.status(404).json({ error: "Assignee not found" });
    return;
  }

  // A team member belongs to a product; only members of the feature's product
  // may be assigned to it.
  if (assignee[0].productId !== feature[0].productId) {
    res
      .status(400)
      .json({ error: "Assignee does not belong to this feature's product" });
    return;
  }

  const [assignment] = await db
    .insert(featureAssignmentsTable)
    .values({
      featureId: params.data.id,
      assigneeId: body.data.assigneeId,
      notes: body.data.notes ?? null,
    })
    .onConflictDoUpdate({
      target: [featureAssignmentsTable.featureId],
      set: {
        assigneeId: body.data.assigneeId,
        notes: body.data.notes ?? null,
      },
    })
    .returning();

  res.json({
    id: assignment.id,
    featureId: assignment.featureId,
    assigneeId: assignment.assigneeId,
    assigneeName: assignee[0].name,
    assigneeRole: assignee[0].role,
    notes: assignment.notes,
    assignedAt: assignment.assignedAt.toISOString(),
  });
});

router.delete("/features/:id/assignment", async (req, res): Promise<void> => {
  const params = UnassignFeatureParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const query = UnassignFeatureQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  // Only act on the assignment when the feature belongs to the scoped tracker.
  const feature = await db
    .select({ id: featuresTable.id })
    .from(featuresTable)
    .where(
      and(
        eq(featuresTable.id, params.data.id),
        eq(featuresTable.trackerId, query.data.trackerId)
      )
    )
    .limit(1);
  if (feature.length === 0) {
    res.status(404).json({ error: "Feature not found" });
    return;
  }

  await db
    .delete(featureAssignmentsTable)
    .where(eq(featureAssignmentsTable.featureId, params.data.id));

  res.sendStatus(204);
});

// Permanently delete a feature row. Cascades to assignment and custom values
// via FK on delete. Superadmin only.
router.delete(
  "/features/:id",
  requireRole("superadmin"),
  async (req, res): Promise<void> => {
    const params = DeleteFeatureParams.safeParse({ id: parseId(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }

    const query = DeleteFeatureQueryParams.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ error: query.error.message });
      return;
    }

    // Only delete when the feature belongs to the scoped tracker.
    const feature = await db
      .select({ id: featuresTable.id })
      .from(featuresTable)
      .where(
        and(
          eq(featuresTable.id, params.data.id),
          eq(featuresTable.trackerId, query.data.trackerId)
        )
      )
      .limit(1);
    if (feature.length === 0) {
      res.status(404).json({ error: "Feature not found" });
      return;
    }

    await db
      .delete(featureCustomValuesTable)
      .where(eq(featureCustomValuesTable.featureId, params.data.id));
    await db
      .delete(featureAssignmentsTable)
      .where(eq(featureAssignmentsTable.featureId, params.data.id));

    const deleted = await db
      .delete(featuresTable)
      .where(eq(featuresTable.id, params.data.id))
      .returning({ id: featuresTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ error: "Feature not found" });
      return;
    }

    res.sendStatus(204);
  }
);

// Permanently delete a custom column (scoped to a tracker) and all its stored
// values for that tracker's features. Superadmin only.
router.delete(
  "/custom-columns",
  requireRole("superadmin"),
  async (req, res): Promise<void> => {
    const parsed = DeleteCustomColumnQueryParams.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const { name, trackerId } = parsed.data;

    const deleted = await db
      .delete(customColumnsTable)
      .where(
        and(
          eq(customColumnsTable.name, name),
          eq(customColumnsTable.trackerId, trackerId)
        )
      )
      .returning({ id: customColumnsTable.id });

    if (deleted.length === 0) {
      res.status(404).json({ error: "Custom column not found" });
      return;
    }

    // Remove stored values for this column, limited to features in this tracker.
    const featureIds = await db
      .select({ id: featuresTable.id })
      .from(featuresTable)
      .where(eq(featuresTable.trackerId, trackerId));
    const ids = featureIds.map((f) => f.id);
    if (ids.length > 0) {
      await db
        .delete(featureCustomValuesTable)
        .where(
          and(
            eq(featureCustomValuesTable.columnName, name),
            inArray(featureCustomValuesTable.featureId, ids)
          )
        );
    }

    res.sendStatus(204);
  }
);

export default router;

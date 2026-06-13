import { Router, type IRouter } from "express";
import { eq, and, type SQL } from "drizzle-orm";
import { db } from "@workspace/db";
import {
  teamMembersTable,
  featureAssignmentsTable,
  featuresTable,
  trackersTable,
} from "@workspace/db";
import {
  ListTeamMembersQueryParams,
  GetTeamInsightsQueryParams,
  CreateTeamMemberBody,
  UpdateTeamMemberParams,
  UpdateTeamMemberQueryParams,
  UpdateTeamMemberBody,
  DeleteTeamMemberParams,
  DeleteTeamMemberQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function parseId(raw: string | string[]): number {
  const s = Array.isArray(raw) ? raw[0] : raw;
  return parseInt(s, 10);
}

function firstParam(raw: unknown): string | undefined {
  if (Array.isArray(raw)) return typeof raw[0] === "string" ? raw[0] : undefined;
  return typeof raw === "string" ? raw : undefined;
}

router.get("/team-members", async (req, res): Promise<void> => {
  const parsed = ListTeamMembersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const members = await db
    .select()
    .from(teamMembersTable)
    .where(eq(teamMembersTable.productId, parsed.data.productId))
    .orderBy(teamMembersTable.createdAt);
  res.json(
    members.map((m) => ({
      id: m.id,
      name: m.name,
      role: m.role,
      email: m.email,
      createdAt: m.createdAt.toISOString(),
    }))
  );
});

router.get("/team-members/insights", async (req, res): Promise<void> => {
  const parsed = GetTeamInsightsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { productId } = parsed.data;
  const phase = firstParam(req.query.phase);
  const category = firstParam(req.query.category);

  const conditions: SQL[] = [eq(trackersTable.productId, productId)];
  if (phase && phase !== "all") {
    conditions.push(eq(featuresTable.phase, phase));
  }
  if (category && category !== "all") {
    conditions.push(eq(featuresTable.category, category));
  }

  const [members, assignmentRows] = await Promise.all([
    db
      .select()
      .from(teamMembersTable)
      .where(eq(teamMembersTable.productId, productId))
      .orderBy(teamMembersTable.name),
    db
      .select({
        assigneeId: featureAssignmentsTable.assigneeId,
        featureId: featuresTable.id,
        feature: featuresTable.feature,
        category: featuresTable.category,
        module: featuresTable.module,
        phase: featuresTable.phase,
        status: featuresTable.status,
      })
      .from(featureAssignmentsTable)
      .innerJoin(featuresTable, eq(featureAssignmentsTable.featureId, featuresTable.id))
      .innerJoin(trackersTable, eq(featuresTable.trackerId, trackersTable.id))
      .where(and(...conditions))
      .orderBy(featuresTable.module, featuresTable.feature),
  ]);

  const byMember = new Map<
    number,
    {
      featureId: number;
      feature: string;
      category: string;
      module: string;
      phase: string;
      status: string;
    }[]
  >();
  for (const row of assignmentRows) {
    const arr = byMember.get(row.assigneeId) ?? [];
    arr.push({
      featureId: row.featureId,
      feature: row.feature,
      category: row.category,
      module: row.module,
      phase: row.phase,
      status: row.status,
    });
    byMember.set(row.assigneeId, arr);
  }

  res.json(
    members.map((m) => {
      const assignments = byMember.get(m.id) ?? [];
      return {
        id: m.id,
        name: m.name,
        role: m.role,
        email: m.email,
        totalAssigned: assignments.length,
        assignments,
      };
    })
  );
});

router.post("/team-members", async (req, res): Promise<void> => {
  const parsed = CreateTeamMemberBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [member] = await db
    .insert(teamMembersTable)
    .values({
      productId: parsed.data.productId,
      name: parsed.data.name,
      role: parsed.data.role ?? null,
      email: parsed.data.email ?? null,
    })
    .returning();

  res.status(201).json({
    id: member.id,
    name: member.name,
    role: member.role,
    email: member.email,
    createdAt: member.createdAt.toISOString(),
  });
});

router.patch("/team-members/:id", async (req, res): Promise<void> => {
  const params = UpdateTeamMemberParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const query = UpdateTeamMemberQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const parsed = UpdateTeamMemberBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updates: Partial<{ name: string; role: string | null; email: string | null }> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.role !== undefined) updates.role = parsed.data.role;
  if (parsed.data.email !== undefined) updates.email = parsed.data.email;

  const [member] = await db
    .update(teamMembersTable)
    .set(updates)
    .where(
      and(
        eq(teamMembersTable.id, params.data.id),
        eq(teamMembersTable.productId, query.data.productId)
      )
    )
    .returning();

  if (!member) {
    res.status(404).json({ error: "Team member not found" });
    return;
  }

  res.json({
    id: member.id,
    name: member.name,
    role: member.role,
    email: member.email,
    createdAt: member.createdAt.toISOString(),
  });
});

router.delete("/team-members/:id", async (req, res): Promise<void> => {
  const params = DeleteTeamMemberParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const query = DeleteTeamMemberQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  // Only delete when the member belongs to the scoped product.
  const member = await db
    .select({ id: teamMembersTable.id })
    .from(teamMembersTable)
    .where(
      and(
        eq(teamMembersTable.id, params.data.id),
        eq(teamMembersTable.productId, query.data.productId)
      )
    )
    .limit(1);
  if (member.length === 0) {
    res.status(404).json({ error: "Team member not found" });
    return;
  }

  await db
    .delete(featureAssignmentsTable)
    .where(eq(featureAssignmentsTable.assigneeId, params.data.id));

  await db.delete(teamMembersTable).where(eq(teamMembersTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;

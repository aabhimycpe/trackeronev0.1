import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, appUsersTable, type AppUser } from "@workspace/db";
import { CreateUserBody, UpdateUserBody, UpdateUserParams, DeleteUserParams } from "@workspace/api-zod";
import { hashPassword } from "../auth/password";

const router: IRouter = Router();

function parseId(raw: string | string[]): number {
  const s = Array.isArray(raw) ? raw[0] : raw;
  return parseInt(s, 10);
}

function toUser(user: AppUser) {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt.toISOString(),
  };
}

router.get("/admin/users", async (_req, res): Promise<void> => {
  const users = await db.select().from(appUsersTable).orderBy(appUsersTable.createdAt);
  res.json(users.map(toUser));
});

router.post("/admin/users", async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const username = parsed.data.username.trim();
  const [existing] = await db
    .select()
    .from(appUsersTable)
    .where(eq(appUsersTable.username, username));
  if (existing) {
    res.status(409).json({ error: "A user with that username already exists" });
    return;
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const [user] = await db
    .insert(appUsersTable)
    .values({
      username,
      passwordHash,
      role: parsed.data.role,
      isActive: true,
      mustChangePassword: true,
    })
    .returning();

  res.status(201).json(toUser(user));
});

router.patch("/admin/users/:id", async (req, res): Promise<void> => {
  const params = UpdateUserParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [target] = await db
    .select()
    .from(appUsersTable)
    .where(eq(appUsersTable.id, params.data.id));
  if (!target) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const isSelf = req.user?.id === params.data.id;
  if (isSelf && parsed.data.role !== undefined && parsed.data.role !== target.role) {
    res.status(400).json({ error: "You cannot change your own role" });
    return;
  }
  if (isSelf && parsed.data.isActive === false) {
    res.status(400).json({ error: "You cannot deactivate your own account" });
    return;
  }

  const updates: Partial<{
    role: "superadmin" | "user";
    isActive: boolean;
    passwordHash: string;
    mustChangePassword: boolean;
  }> = {};

  if (parsed.data.role !== undefined) updates.role = parsed.data.role;
  if (parsed.data.isActive !== undefined) updates.isActive = parsed.data.isActive;
  if (parsed.data.password !== undefined) {
    updates.passwordHash = await hashPassword(parsed.data.password);
    updates.mustChangePassword = true;
  }

  if (Object.keys(updates).length === 0) {
    res.json(toUser(target));
    return;
  }

  const [user] = await db
    .update(appUsersTable)
    .set(updates)
    .where(eq(appUsersTable.id, params.data.id))
    .returning();

  res.json(toUser(user));
});

router.delete("/admin/users/:id", async (req, res): Promise<void> => {
  const params = DeleteUserParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  if (req.user && req.user.id === params.data.id) {
    res.status(400).json({ error: "You cannot delete your own account" });
    return;
  }

  await db.delete(appUsersTable).where(eq(appUsersTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;

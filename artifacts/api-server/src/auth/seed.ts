import { eq } from "drizzle-orm";
import { db, appUsersTable } from "@workspace/db";
import { hashPassword } from "./password";
import { logger } from "../lib/logger";

const DEFAULT_USERNAME = "superadmin";
const DEFAULT_PASSWORD = "admin123";

export async function ensureDefaultSuperadmin(): Promise<void> {
  const [existing] = await db
    .select()
    .from(appUsersTable)
    .where(eq(appUsersTable.username, DEFAULT_USERNAME));

  if (existing) return;

  const passwordHash = await hashPassword(DEFAULT_PASSWORD);
  await db.insert(appUsersTable).values({
    username: DEFAULT_USERNAME,
    passwordHash,
    role: "superadmin",
    isActive: true,
    mustChangePassword: false,
  });

  logger.info({ username: DEFAULT_USERNAME }, "Seeded default superadmin user");
}

import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { sql } from "drizzle-orm";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

async function main() {
  console.log("Truncating feature_assignments, feature_statuses, features...");
  await db.execute(
    sql`TRUNCATE feature_assignments, feature_statuses, features RESTART IDENTITY CASCADE`
  );
  console.log("Done. Run `pnpm --filter @workspace/scripts run seed` to reload from Excel.");
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

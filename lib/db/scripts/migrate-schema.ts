import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { sql } from "drizzle-orm";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

async function main() {
  console.log("Applying schema migration...");

  // modules: add code and sort_order
  await db.execute(sql`
    ALTER TABLE modules
      ADD COLUMN IF NOT EXISTS code TEXT,
      ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0
  `);

  // unique index on modules.code (partial: only non-null values)
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS modules_code_unique
      ON modules (code)
      WHERE code IS NOT NULL
  `);

  // sub_modules: add sort_order
  await db.execute(sql`
    ALTER TABLE sub_modules
      ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0
  `);

  // Create timeline_phase enum if not exists
  await db.execute(sql`
    DO $$ BEGIN
      CREATE TYPE timeline_phase AS ENUM ('phase_0', 'phase_1', 'phase_2', 'tbd', 'na');
    EXCEPTION WHEN duplicate_object THEN null;
    END $$
  `);

  // features: add timeline_phase, sort_order
  await db.execute(sql`
    ALTER TABLE features
      ADD COLUMN IF NOT EXISTS timeline_phase timeline_phase NOT NULL DEFAULT 'tbd',
      ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0
  `);

  // index on timeline_phase
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS features_timeline_phase_idx
      ON features (timeline_phase)
  `);

  console.log("Migration complete.");
  await pool.end();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});

import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { sql } from "drizzle-orm";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

// Migrates the single-tracker schema to the Product -> Tracker -> Feature
// hierarchy. Idempotent: safe to run repeatedly. All existing data is assigned
// to a new "Assure Pro" product under a default "Requirements Tracker".
async function main() {
  console.log("Applying multi-product migration...");

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS products (
      id serial PRIMARY KEY,
      name text NOT NULL,
      slug text NOT NULL,
      description text,
      sort_order integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS products_slug_idx ON products (slug)
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS trackers (
      id serial PRIMARY KEY,
      product_id integer NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      name text NOT NULL,
      slug text NOT NULL,
      description text,
      sort_order integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS trackers_product_slug_idx ON trackers (product_id, slug)
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS trackers_product_idx ON trackers (product_id)
  `);

  // Seed the default product + tracker that all existing data migrates into.
  await db.execute(sql`
    INSERT INTO products (name, slug, description, sort_order)
    VALUES ('Assure Pro', 'assure-pro', 'Migrated requirements', 0)
    ON CONFLICT (slug) DO NOTHING
  `);
  await db.execute(sql`
    INSERT INTO trackers (product_id, name, slug, description, sort_order)
    SELECT p.id, 'Requirements Tracker', 'requirements-tracker', 'Default tracker', 0
    FROM products p WHERE p.slug = 'assure-pro'
    ON CONFLICT (product_id, slug) DO NOTHING
  `);

  const idResult = await db.execute(sql`
    SELECT t.id AS tracker_id, p.id AS product_id
    FROM trackers t JOIN products p ON t.product_id = p.id
    WHERE p.slug = 'assure-pro' AND t.slug = 'requirements-tracker'
    LIMIT 1
  `);
  const ids = idResult.rows[0] as { tracker_id: number; product_id: number };
  if (!ids) throw new Error("Default product/tracker not found after seed");
  const { tracker_id: trackerId, product_id: productId } = ids;
  console.log(`Default product_id=${productId}, tracker_id=${trackerId}`);

  // ---- features.tracker_id ----
  await db.execute(sql`ALTER TABLE features ADD COLUMN IF NOT EXISTS tracker_id integer`);
  await db.execute(
    sql`UPDATE features SET tracker_id = ${trackerId} WHERE tracker_id IS NULL`
  );
  await db.execute(sql`ALTER TABLE features ALTER COLUMN tracker_id SET NOT NULL`);
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE features ADD CONSTRAINT features_tracker_id_trackers_id_fk
        FOREIGN KEY (tracker_id) REFERENCES trackers(id) ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$
  `);
  await db.execute(sql`DROP INDEX IF EXISTS features_source_row_key_idx`);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS features_tracker_source_row_key_idx
      ON features (tracker_id, source_row_key)
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS features_tracker_idx ON features (tracker_id)
  `);

  // ---- custom_columns.tracker_id ----
  await db.execute(sql`ALTER TABLE custom_columns ADD COLUMN IF NOT EXISTS tracker_id integer`);
  await db.execute(
    sql`UPDATE custom_columns SET tracker_id = ${trackerId} WHERE tracker_id IS NULL`
  );
  await db.execute(sql`ALTER TABLE custom_columns ALTER COLUMN tracker_id SET NOT NULL`);
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE custom_columns ADD CONSTRAINT custom_columns_tracker_id_trackers_id_fk
        FOREIGN KEY (tracker_id) REFERENCES trackers(id) ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$
  `);
  await db.execute(sql`DROP INDEX IF EXISTS custom_columns_name_idx`);
  await db.execute(sql`
    CREATE UNIQUE INDEX IF NOT EXISTS custom_columns_tracker_name_idx
      ON custom_columns (tracker_id, name)
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS custom_columns_tracker_idx ON custom_columns (tracker_id)
  `);

  // ---- team_members.product_id ----
  await db.execute(sql`ALTER TABLE team_members ADD COLUMN IF NOT EXISTS product_id integer`);
  await db.execute(
    sql`UPDATE team_members SET product_id = ${productId} WHERE product_id IS NULL`
  );
  await db.execute(sql`ALTER TABLE team_members ALTER COLUMN product_id SET NOT NULL`);
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE team_members ADD CONSTRAINT team_members_product_id_products_id_fk
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$
  `);
  await db.execute(sql`
    CREATE INDEX IF NOT EXISTS team_members_product_idx ON team_members (product_id)
  `);

  // ---- import_jobs.product_id + tracker_id ----
  await db.execute(sql`ALTER TABLE import_jobs ADD COLUMN IF NOT EXISTS product_id integer`);
  await db.execute(sql`ALTER TABLE import_jobs ADD COLUMN IF NOT EXISTS tracker_id integer`);
  await db.execute(
    sql`UPDATE import_jobs SET product_id = ${productId} WHERE product_id IS NULL`
  );
  await db.execute(
    sql`UPDATE import_jobs SET tracker_id = ${trackerId} WHERE tracker_id IS NULL`
  );
  await db.execute(sql`ALTER TABLE import_jobs ALTER COLUMN product_id SET NOT NULL`);
  await db.execute(sql`ALTER TABLE import_jobs ALTER COLUMN tracker_id SET NOT NULL`);
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE import_jobs ADD CONSTRAINT import_jobs_product_id_products_id_fk
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$
  `);
  await db.execute(sql`
    DO $$ BEGIN
      ALTER TABLE import_jobs ADD CONSTRAINT import_jobs_tracker_id_trackers_id_fk
        FOREIGN KEY (tracker_id) REFERENCES trackers(id) ON DELETE CASCADE;
    EXCEPTION WHEN duplicate_object THEN null; END $$
  `);

  // ---- feature_assignments: switch FKs to ON DELETE CASCADE ----
  await db.execute(sql`
    ALTER TABLE feature_assignments
      DROP CONSTRAINT IF EXISTS feature_assignments_feature_id_features_id_fk
  `);
  await db.execute(sql`
    ALTER TABLE feature_assignments
      ADD CONSTRAINT feature_assignments_feature_id_features_id_fk
      FOREIGN KEY (feature_id) REFERENCES features(id) ON DELETE CASCADE
  `);
  await db.execute(sql`
    ALTER TABLE feature_assignments
      DROP CONSTRAINT IF EXISTS feature_assignments_assignee_id_team_members_id_fk
  `);
  await db.execute(sql`
    ALTER TABLE feature_assignments
      ADD CONSTRAINT feature_assignments_assignee_id_team_members_id_fk
      FOREIGN KEY (assignee_id) REFERENCES team_members(id) ON DELETE CASCADE
  `);

  const counts = await db.execute(sql`
    SELECT
      (SELECT COUNT(*) FROM features) AS features,
      (SELECT COUNT(*) FROM features WHERE tracker_id = ${trackerId}) AS features_scoped,
      (SELECT COUNT(*) FROM team_members) AS team,
      (SELECT COUNT(*) FROM custom_columns) AS custom_columns,
      (SELECT COUNT(*) FROM import_jobs) AS import_jobs
  `);
  console.log("Post-migration counts:", counts.rows[0]);
  console.log("Migration complete.");
  await pool.end();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});

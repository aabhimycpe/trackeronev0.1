import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { GetFilterOptionsQueryParams } from "@workspace/api-zod";
import { resolveScope, scopeSqlFragment } from "./scope";

const router: IRouter = Router();

router.get("/filters/options", async (req, res): Promise<void> => {
  const parsed = GetFilterOptionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { scope, error } = resolveScope(parsed.data.trackerId, parsed.data.productId);
  if (!scope) {
    res.status(400).json({ error });
    return;
  }
  const scopeSql = scopeSqlFragment(scope, sql`tracker_id`);

  const [categories, modules, phases, statuses] = await Promise.all([
    db.execute(
      sql`SELECT DISTINCT category AS v FROM features WHERE ${scopeSql} AND category <> '' ORDER BY v`
    ),
    db.execute(
      sql`SELECT DISTINCT module AS v FROM features WHERE ${scopeSql} AND module <> '' ORDER BY v`
    ),
    db.execute(
      sql`SELECT DISTINCT phase AS v FROM features WHERE ${scopeSql} ORDER BY v`
    ),
    db.execute(
      sql`SELECT DISTINCT status AS v FROM features WHERE ${scopeSql} ORDER BY v`
    ),
  ]);

  const pluck = (r: { rows: Record<string, unknown>[] }): string[] =>
    r.rows.map((row) => String(row.v));

  res.json({
    categories: pluck(categories),
    modules: pluck(modules),
    phases: pluck(phases),
    statuses: pluck(statuses),
  });
});

export default router;

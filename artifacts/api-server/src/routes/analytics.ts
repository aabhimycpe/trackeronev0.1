import { Router, type IRouter, type Request } from "express";
import { sql, type SQL } from "drizzle-orm";
import { db } from "@workspace/db";
import { resolveScopeFromQuery, scopeSqlFragment, type Scope } from "./scope";

const router: IRouter = Router();

function calcPercent(part: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((part / total) * 1000) / 10;
}

function firstParam(raw: unknown): string | undefined {
  if (Array.isArray(raw)) return typeof raw[0] === "string" ? raw[0] : undefined;
  return typeof raw === "string" ? raw : undefined;
}

// Build a WHERE clause scoped to a tracker (or whole product) plus the shared
// Category / Phase / Status filters.
function buildWhere(req: Request, scope: Scope): SQL {
  const category = firstParam(req.query.category);
  const phase = firstParam(req.query.phase);
  const status = firstParam(req.query.status);

  const conditions: SQL[] = [scopeSqlFragment(scope, sql`f.tracker_id`)];
  if (category && category !== "all") conditions.push(sql`f.category = ${category}`);
  if (phase && phase !== "all") conditions.push(sql`f.phase = ${phase}`);
  if (status && status !== "all") conditions.push(sql`f.status = ${status}`);

  return sql`WHERE ${sql.join(conditions, sql` AND `)}`;
}

type GroupRow = {
  label: string;
  completed: string;
  in_progress: string;
  not_started: string;
  other: string;
  total: string;
};

function mapGroupRow(r: GroupRow) {
  const total = parseInt(r.total, 10);
  const completed = parseInt(r.completed, 10);
  return {
    total,
    completed,
    inProgress: parseInt(r.in_progress, 10),
    notStarted: parseInt(r.not_started, 10),
    other: parseInt(r.other, 10),
    completedPercent: calcPercent(completed, total),
  };
}

const GROUP_AGG = sql`
  COUNT(*) FILTER (WHERE f.status = 'Completed') AS completed,
  COUNT(*) FILTER (WHERE f.status = 'In Progress') AS in_progress,
  COUNT(*) FILTER (WHERE f.status = 'Not Started') AS not_started,
  COUNT(*) FILTER (WHERE f.status NOT IN ('Completed', 'In Progress', 'Not Started')) AS other,
  COUNT(*) AS total
`;

router.get("/analytics/overview", async (req, res): Promise<void> => {
  const { scope, error } = resolveScopeFromQuery(req.query);
  if (!scope) {
    res.status(400).json({ error });
    return;
  }
  const whereClause = buildWhere(req, scope);

  const result = await db.execute(sql`
    SELECT ${GROUP_AGG}
    FROM features f
    ${whereClause}
  `);

  const row = result.rows[0] as Omit<GroupRow, "label">;
  const mapped = mapGroupRow({ ...row, label: "" });

  res.json({
    total: mapped.total,
    completed: mapped.completed,
    inProgress: mapped.inProgress,
    notStarted: mapped.notStarted,
    other: mapped.other,
    completedPercent: mapped.completedPercent,
  });
});

router.get("/analytics/by-category", async (req, res): Promise<void> => {
  const { scope, error } = resolveScopeFromQuery(req.query);
  if (!scope) {
    res.status(400).json({ error });
    return;
  }
  const whereClause = buildWhere(req, scope);

  const result = await db.execute(sql`
    SELECT COALESCE(NULLIF(f.category, ''), 'Uncategorized') AS label, ${GROUP_AGG}
    FROM features f
    ${whereClause}
    GROUP BY COALESCE(NULLIF(f.category, ''), 'Uncategorized')
    ORDER BY label
  `);

  res.json(
    (result.rows as GroupRow[]).map((r) => ({ category: r.label, ...mapGroupRow(r) }))
  );
});

router.get("/analytics/by-phase", async (req, res): Promise<void> => {
  const { scope, error } = resolveScopeFromQuery(req.query);
  if (!scope) {
    res.status(400).json({ error });
    return;
  }
  const whereClause = buildWhere(req, scope);

  const result = await db.execute(sql`
    SELECT f.phase AS label, ${GROUP_AGG}
    FROM features f
    ${whereClause}
    GROUP BY f.phase
    ORDER BY f.phase
  `);

  res.json(
    (result.rows as GroupRow[]).map((r) => ({ phase: r.label, ...mapGroupRow(r) }))
  );
});

router.get("/analytics/by-status", async (req, res): Promise<void> => {
  const { scope, error } = resolveScopeFromQuery(req.query);
  if (!scope) {
    res.status(400).json({ error });
    return;
  }
  const whereClause = buildWhere(req, scope);

  const result = await db.execute(sql`
    SELECT f.status AS label, COUNT(*) AS total
    FROM features f
    ${whereClause}
    GROUP BY f.status
    ORDER BY total DESC, f.status
  `);

  const rows = result.rows as { label: string; total: string }[];
  const grandTotal = rows.reduce((sum, r) => sum + parseInt(r.total, 10), 0);

  res.json(
    rows.map((r) => {
      const count = parseInt(r.total, 10);
      return {
        status: r.label,
        count,
        percent: calcPercent(count, grandTotal),
      };
    })
  );
});

// Cross-product breakdown: every product with each of its trackers and that
// tracker's aggregate requirement status. Not scoped to a single tracker and
// intentionally ignores the category/phase/status filters — this is a
// portfolio-wide view. Trackers with zero features are included via LEFT JOIN.
router.get("/analytics/by-tracker", async (_req, res): Promise<void> => {
  const result = await db.execute(sql`
    SELECT
      p.id AS product_id,
      p.name AS product_name,
      t.id AS tracker_id,
      t.name AS tracker_name,
      COUNT(f.id) FILTER (WHERE f.status = 'Completed') AS completed,
      COUNT(f.id) FILTER (WHERE f.status = 'In Progress') AS in_progress,
      COUNT(f.id) FILTER (WHERE f.status = 'Not Started') AS not_started,
      COUNT(f.id) FILTER (WHERE f.status NOT IN ('Completed', 'In Progress', 'Not Started')) AS other,
      COUNT(f.id) AS total
    FROM products p
    JOIN trackers t ON t.product_id = p.id
    LEFT JOIN features f ON f.tracker_id = t.id
    GROUP BY p.id, p.name, p.sort_order, t.id, t.name, t.sort_order
    ORDER BY p.sort_order, p.name, t.sort_order, t.name
  `);

  type TrackerRow = {
    product_id: number;
    product_name: string;
    tracker_id: number;
    tracker_name: string;
    completed: string;
    in_progress: string;
    not_started: string;
    other: string;
    total: string;
  };

  const rows = result.rows as TrackerRow[];

  type ProductOut = {
    id: number;
    name: string;
    trackers: Array<{
      id: number;
      name: string;
      total: number;
      completed: number;
      inProgress: number;
      notStarted: number;
      other: number;
      completedPercent: number;
    }>;
  };

  const products: ProductOut[] = [];
  const byId = new Map<number, ProductOut>();

  for (const r of rows) {
    let product = byId.get(r.product_id);
    if (!product) {
      product = { id: r.product_id, name: r.product_name, trackers: [] };
      byId.set(r.product_id, product);
      products.push(product);
    }
    const stats = mapGroupRow({ ...r, label: "" });
    product.trackers.push({
      id: r.tracker_id,
      name: r.tracker_name,
      total: stats.total,
      completed: stats.completed,
      inProgress: stats.inProgress,
      notStarted: stats.notStarted,
      other: stats.other,
      completedPercent: stats.completedPercent,
    });
  }

  res.json(products);
});

export default router;

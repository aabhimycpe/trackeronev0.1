import { Router, type IRouter } from "express";
import { eq, and, asc, sql, ne } from "drizzle-orm";
import {
  db,
  productsTable,
  trackersTable,
  type Product,
  type Tracker,
} from "@workspace/db";
import {
  CreateProductBody,
  UpdateProductParams,
  UpdateProductBody,
  DeleteProductParams,
  ListTrackersParams,
  CreateTrackerParams,
  CreateTrackerBody,
  UpdateTrackerParams,
  UpdateTrackerBody,
  DeleteTrackerParams,
} from "@workspace/api-zod";
import { requireRole } from "../auth/middleware";

const router: IRouter = Router();

function parseId(raw: string | string[]): number {
  const s = Array.isArray(raw) ? raw[0] : raw;
  return parseInt(s, 10);
}

function slugBase(raw: string): string {
  return (raw ?? "")
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Find a slug derived from `name` that is unique within `existing`.
function uniqueSlug(name: string, existing: Set<string>): string {
  const base = slugBase(name) || "item";
  if (!existing.has(base)) return base;
  let i = 2;
  while (existing.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

function serializeTracker(t: Tracker) {
  return {
    id: t.id,
    productId: t.productId,
    name: t.name,
    slug: t.slug,
    description: t.description,
    sortOrder: t.sortOrder,
  };
}

function serializeProduct(p: Product, trackerCount: number) {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    sortOrder: p.sortOrder,
    trackerCount,
  };
}

// List all products with a count of their trackers.
router.get("/products", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      product: productsTable,
      trackerCount: sql<number>`count(${trackersTable.id})::int`,
    })
    .from(productsTable)
    .leftJoin(trackersTable, eq(trackersTable.productId, productsTable.id))
    .groupBy(productsTable.id)
    .orderBy(asc(productsTable.sortOrder), asc(productsTable.id));

  res.json(rows.map((r) => serializeProduct(r.product, r.trackerCount)));
});

// Create a product; a default tracker is created alongside it. Superadmin only.
router.post("/products", requireRole("superadmin"), async (req, res): Promise<void> => {
  const body = CreateProductBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const created = await db.transaction(async (tx) => {
    const existing = await tx
      .select({ slug: productsTable.slug })
      .from(productsTable);
    const slugs = new Set(existing.map((e) => e.slug));

    const maxOrder = await tx
      .select({ max: sql<number>`coalesce(max(${productsTable.sortOrder}), -1)::int` })
      .from(productsTable);

    const [product] = await tx
      .insert(productsTable)
      .values({
        name: body.data.name,
        slug: uniqueSlug(body.data.name, slugs),
        description: body.data.description ?? null,
        sortOrder: (maxOrder[0]?.max ?? -1) + 1,
      })
      .returning();

    await tx.insert(trackersTable).values({
      productId: product.id,
      name: "Requirements Tracker",
      slug: "requirements-tracker",
      description: null,
      sortOrder: 0,
    });

    return product;
  });

  res.status(201).json(serializeProduct(created, 1));
});

// Rename / edit a product. Superadmin only.
router.patch("/products/:id", requireRole("superadmin"), async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateProductBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Partial<typeof productsTable.$inferInsert> = {};
  if (body.data.name !== undefined) updates.name = body.data.name;
  if (body.data.description !== undefined) updates.description = body.data.description;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No editable fields provided" });
    return;
  }

  const [updated] = await db
    .update(productsTable)
    .set(updates)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const countRows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(trackersTable)
    .where(eq(trackersTable.productId, updated.id));

  res.json(serializeProduct(updated, countRows[0]?.count ?? 0));
});

// Delete a product and everything under it (cascades via FK). Superadmin only.
// The last remaining product cannot be deleted so the app always has data scope.
router.delete("/products/:id", requireRole("superadmin"), async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const remaining = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(productsTable)
    .where(ne(productsTable.id, params.data.id));
  if ((remaining[0]?.count ?? 0) === 0) {
    res.status(409).json({ error: "Cannot delete the last remaining product" });
    return;
  }

  const deleted = await db
    .delete(productsTable)
    .where(eq(productsTable.id, params.data.id))
    .returning({ id: productsTable.id });

  if (deleted.length === 0) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.sendStatus(204);
});

// List trackers for a product.
router.get("/products/:id/trackers", async (req, res): Promise<void> => {
  const params = ListTrackersParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select()
    .from(trackersTable)
    .where(eq(trackersTable.productId, params.data.id))
    .orderBy(asc(trackersTable.sortOrder), asc(trackersTable.id));

  res.json(rows.map(serializeTracker));
});

// Create a tracker under a product. Superadmin only.
router.post(
  "/products/:id/trackers",
  requireRole("superadmin"),
  async (req, res): Promise<void> => {
    const params = CreateTrackerParams.safeParse({ id: parseId(req.params.id) });
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const body = CreateTrackerBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }

    const [product] = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.id, params.data.id))
      .limit(1);
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const created = await db.transaction(async (tx) => {
      const existing = await tx
        .select({ slug: trackersTable.slug })
        .from(trackersTable)
        .where(eq(trackersTable.productId, params.data.id));
      const slugs = new Set(existing.map((e) => e.slug));

      const maxOrder = await tx
        .select({ max: sql<number>`coalesce(max(${trackersTable.sortOrder}), -1)::int` })
        .from(trackersTable)
        .where(eq(trackersTable.productId, params.data.id));

      const [tracker] = await tx
        .insert(trackersTable)
        .values({
          productId: params.data.id,
          name: body.data.name,
          slug: uniqueSlug(body.data.name, slugs),
          description: body.data.description ?? null,
          sortOrder: (maxOrder[0]?.max ?? -1) + 1,
        })
        .returning();
      return tracker;
    });

    res.status(201).json(serializeTracker(created));
  }
);

// Rename / edit a tracker. Superadmin only.
router.patch("/trackers/:id", requireRole("superadmin"), async (req, res): Promise<void> => {
  const params = UpdateTrackerParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateTrackerBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Partial<typeof trackersTable.$inferInsert> = {};
  if (body.data.name !== undefined) updates.name = body.data.name;
  if (body.data.description !== undefined) updates.description = body.data.description;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No editable fields provided" });
    return;
  }

  const [updated] = await db
    .update(trackersTable)
    .set(updates)
    .where(eq(trackersTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Tracker not found" });
    return;
  }

  res.json(serializeTracker(updated));
});

// Delete a tracker and everything under it (cascades via FK). Superadmin only.
// The last remaining tracker in a product cannot be deleted.
router.delete("/trackers/:id", requireRole("superadmin"), async (req, res): Promise<void> => {
  const params = DeleteTrackerParams.safeParse({ id: parseId(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [tracker] = await db
    .select()
    .from(trackersTable)
    .where(eq(trackersTable.id, params.data.id))
    .limit(1);
  if (!tracker) {
    res.status(404).json({ error: "Tracker not found" });
    return;
  }

  const remaining = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(trackersTable)
    .where(
      and(eq(trackersTable.productId, tracker.productId), ne(trackersTable.id, tracker.id))
    );
  if ((remaining[0]?.count ?? 0) === 0) {
    res.status(409).json({ error: "Cannot delete the last remaining tracker in a product" });
    return;
  }

  await db.delete(trackersTable).where(eq(trackersTable.id, tracker.id));
  res.sendStatus(204);
});

export default router;

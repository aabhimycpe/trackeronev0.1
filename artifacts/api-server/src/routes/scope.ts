import { sql, eq, inArray, type SQL } from "drizzle-orm";
import { db, featuresTable, trackersTable } from "@workspace/db";

// A read request is scoped to either a single tracker or to every tracker in a
// product (the "All trackers" overview). Exactly one of the two is provided.
export type Scope =
  | { kind: "tracker"; trackerId: number }
  | { kind: "product"; productId: number };

// Resolve the scope from already-parsed query values. Callers must pass exactly
// one of trackerId / productId; anything else is a 400.
export function resolveScope(
  trackerId: number | undefined,
  productId: number | undefined
): { scope?: Scope; error?: string } {
  const hasTracker = trackerId != null;
  const hasProduct = productId != null;
  if (hasTracker === hasProduct) {
    return { error: "Provide exactly one of trackerId or productId" };
  }
  return hasTracker
    ? { scope: { kind: "tracker", trackerId } }
    : { scope: { kind: "product", productId: productId! } };
}

function firstParam(raw: unknown): string | undefined {
  if (Array.isArray(raw)) return typeof raw[0] === "string" ? raw[0] : undefined;
  return typeof raw === "string" ? raw : undefined;
}

// Resolve the scope straight from raw express query params (for routes that read
// req.query without a zod schema, e.g. analytics).
export function resolveScopeFromQuery(query: {
  trackerId?: unknown;
  productId?: unknown;
}): { scope?: Scope; error?: string } {
  const trackerRaw = firstParam(query.trackerId);
  const productRaw = firstParam(query.productId);
  const trackerId = trackerRaw ? parseInt(trackerRaw, 10) : undefined;
  const productId = productRaw ? parseInt(productRaw, 10) : undefined;
  if (trackerId != null && Number.isNaN(trackerId)) return { error: "trackerId is invalid" };
  if (productId != null && Number.isNaN(productId)) return { error: "productId is invalid" };
  return resolveScope(
    trackerId != null && !Number.isNaN(trackerId) ? trackerId : undefined,
    productId != null && !Number.isNaN(productId) ? productId : undefined
  );
}

// Drizzle query-builder condition limiting features to the scope.
export function featureScopeCondition(scope: Scope): SQL {
  if (scope.kind === "tracker") {
    return eq(featuresTable.trackerId, scope.trackerId);
  }
  return inArray(
    featuresTable.trackerId,
    db
      .select({ id: trackersTable.id })
      .from(trackersTable)
      .where(eq(trackersTable.productId, scope.productId))
  );
}

// Raw-SQL fragment limiting a tracker-id column to the scope. `col` is the
// column expression to compare (e.g. sql`f.tracker_id` or sql`tracker_id`).
export function scopeSqlFragment(scope: Scope, col: SQL): SQL {
  if (scope.kind === "tracker") {
    return sql`${col} = ${scope.trackerId}`;
  }
  return sql`${col} IN (SELECT id FROM trackers WHERE product_id = ${scope.productId})`;
}

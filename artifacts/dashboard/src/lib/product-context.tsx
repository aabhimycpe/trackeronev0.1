import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { keepPreviousData } from "@tanstack/react-query";
import {
  useListProducts,
  useListTrackers,
  getListTrackersQueryKey,
  type Product,
  type Tracker,
} from "@workspace/api-client-react";
import { Spinner } from "@/components/ui/spinner";

// The tracker dropdown can either point at a single tracker (its id) or the
// "All trackers" combined overview (the "all" sentinel).
export type TrackerSelection = number | "all";

interface ProductContextValue {
  products: Product[];
  trackers: Tracker[];
  product: Product;
  tracker: Tracker;
  productId: number;
  // Concrete tracker id, always a real tracker. In "All trackers" mode this
  // falls back to the first tracker so write-scoped components keep working.
  trackerId: number;
  // The raw dropdown selection ("all" or a tracker id).
  trackerSelection: TrackerSelection;
  // True when the combined, read-only "All trackers" overview is active.
  isAllTrackers: boolean;
  setProductId: (id: number) => void;
  setTrackerId: (selection: TrackerSelection) => void;
}

const ProductContext = createContext<ProductContextValue | null>(null);

const PRODUCT_KEY = "trackerone.productId";
const trackerKey = (productId: number) => `trackerone.trackerId.${productId}`;
const DEFAULT_PRODUCT_NAME = "Assure Pro";
const ALL = "all" as const;

function readNum(key: string): number | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

// Read a stored tracker selection, which may be the "all" sentinel or a number.
function readSelection(key: string): TrackerSelection | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    if (raw === ALL) return ALL;
    const n = parseInt(raw, 10);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function writeValue(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage errors (private mode, etc.)
  }
}

export function ProductProvider({ children }: { children: ReactNode }) {
  const { data: products } = useListProducts();
  const [productId, setProductIdState] = useState<number | null>(null);

  // Pick the active product once products load (stored → "Assure Pro" → first).
  useEffect(() => {
    if (!products || products.length === 0) return;
    setProductIdState((current) => {
      if (current && products.some((p) => p.id === current)) return current;
      const stored = readNum(PRODUCT_KEY);
      if (stored && products.some((p) => p.id === stored)) return stored;
      const preferred = products.find((p) => p.name === DEFAULT_PRODUCT_NAME);
      return preferred?.id ?? products[0].id;
    });
  }, [products]);

  const { data: trackers } = useListTrackers(productId ?? 0, {
    query: {
      queryKey: getListTrackersQueryKey(productId ?? 0),
      enabled: productId != null,
      placeholderData: keepPreviousData,
    },
  });

  const [trackerSelection, setTrackerSelectionState] =
    useState<TrackerSelection | null>(null);

  // Pick the active tracker selection once trackers for the current product load.
  useEffect(() => {
    if (productId == null || !trackers || trackers.length === 0) return;
    setTrackerSelectionState((current) => {
      if (current === ALL) return ALL;
      if (current && trackers.some((t) => t.id === current)) return current;
      const stored = readSelection(trackerKey(productId));
      if (stored === ALL) return ALL;
      if (stored && trackers.some((t) => t.id === stored)) return stored;
      return trackers[0].id;
    });
  }, [productId, trackers]);

  const setProductId = (id: number) => {
    if (id === productId) return;
    writeValue(PRODUCT_KEY, String(id));
    setProductIdState(id);
    // Force re-pick of the tracker for the newly selected product.
    setTrackerSelectionState(readSelection(trackerKey(id)));
  };

  const setTrackerId = (selection: TrackerSelection) => {
    if (productId != null) writeValue(trackerKey(productId), String(selection));
    setTrackerSelectionState(selection);
  };

  const isAllTrackers = trackerSelection === ALL;
  // The concrete tracker used for any write-scoped action; in All mode this is
  // simply the first tracker of the product.
  const trackerId =
    isAllTrackers
      ? trackers?.[0]?.id ?? null
      : typeof trackerSelection === "number"
        ? trackerSelection
        : null;

  const product = products?.find((p) => p.id === productId) ?? null;
  const tracker = trackers?.find((t) => t.id === trackerId) ?? null;

  if (
    !products ||
    !trackers ||
    !product ||
    !tracker ||
    productId == null ||
    trackerId == null ||
    trackerSelection == null
  ) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  const value: ProductContextValue = {
    products,
    trackers,
    product,
    tracker,
    productId,
    trackerId,
    trackerSelection,
    isAllTrackers,
    setProductId,
    setTrackerId,
  };

  return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}

export function useProduct(): ProductContextValue {
  const ctx = useContext(ProductContext);
  if (!ctx) throw new Error("useProduct must be used within a ProductProvider");
  return ctx;
}

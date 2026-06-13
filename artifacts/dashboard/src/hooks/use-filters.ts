import { useCallback, useMemo } from "react";
import { useSearchParams } from "wouter";

export type FilterKey = "category" | "phase" | "status" | "hiddenColumns";

export interface Filters {
  category: string;
  phase: string;
  status: string;
  hiddenColumns: string[];
}

export interface UseFiltersResult {
  filters: Filters;
  setFilter: (key: Exclude<FilterKey, "hiddenColumns">, value: string) => void;
  toggleHiddenColumn: (key: string) => void;
  setHiddenColumns: (keys: string[]) => void;
  reset: () => void;
  hasActiveFilters: boolean;
}

const FILTER_KEYS: FilterKey[] = ["category", "phase", "status", "hiddenColumns"];

export function useFilters(): UseFiltersResult {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo<Filters>(() => {
    const hiddenCols = searchParams.get("hiddenColumns");
    return {
      category: searchParams.get("category") ?? "",
      phase: searchParams.get("phase") ?? "",
      status: searchParams.get("status") ?? "",
      hiddenColumns: hiddenCols ? hiddenCols.split(",").filter(Boolean) : [],
    };
  }, [searchParams]);

  const setFilter = useCallback(
    (key: Exclude<FilterKey, "hiddenColumns">, value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value && value !== "all") {
            next.set(key, value);
          } else {
            next.delete(key);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const setHiddenColumns = useCallback(
    (keys: string[]) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (keys.length > 0) {
            next.set("hiddenColumns", keys.join(","));
          } else {
            next.delete("hiddenColumns");
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const toggleHiddenColumn = useCallback(
    (key: string) => {
      const current = filters.hiddenColumns;
      const next = current.includes(key)
        ? current.filter((c) => c !== key)
        : [...current, key];
      setHiddenColumns(next);
    },
    [filters.hiddenColumns, setHiddenColumns]
  );

  const reset = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const key of FILTER_KEYS) next.delete(key);
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  const hasActiveFilters =
    !!filters.category ||
    !!filters.phase ||
    !!filters.status ||
    filters.hiddenColumns.length > 0;

  return {
    filters,
    setFilter,
    toggleHiddenColumn,
    setHiddenColumns,
    reset,
    hasActiveFilters,
  };
}

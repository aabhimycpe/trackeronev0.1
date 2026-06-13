import {
  useGetFilterOptions,
  getGetFilterOptionsQueryKey,
} from "@workspace/api-client-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Filter, X } from "lucide-react";
import { useFilters } from "@/hooks/use-filters";
import { useProduct } from "@/lib/product-context";

interface FilterBarProps {
  show?: Array<"category" | "phase" | "status">;
}

export function FilterBar({ show = ["category", "phase", "status"] }: FilterBarProps) {
  const { filters, setFilter, reset, hasActiveFilters } = useFilters();
  const { trackerId } = useProduct();

  const params = { trackerId };
  const { data: options } = useGetFilterOptions(params, {
    query: { queryKey: getGetFilterOptionsQueryKey(params) },
  });

  return (
    <div
      className="flex flex-wrap items-center gap-3 p-4 bg-card border rounded-lg"
      data-testid="filter-bar"
    >
      <div className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
        <Filter className="h-4 w-4" />
        Filters
      </div>

      {show.includes("category") && (
        <Select
          value={filters.category || "all"}
          onValueChange={(v) => setFilter("category", v)}
        >
          <SelectTrigger className="h-9 w-52 text-sm" data-testid="filter-category">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {(options?.categories ?? []).map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {show.includes("phase") && (
        <Select
          value={filters.phase || "all"}
          onValueChange={(v) => setFilter("phase", v)}
        >
          <SelectTrigger className="h-9 w-36 text-sm" data-testid="filter-phase">
            <SelectValue placeholder="All Phases" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Phases</SelectItem>
            {(options?.phases ?? []).map((p) => (
              <SelectItem key={p} value={p}>
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {show.includes("status") && (
        <Select
          value={filters.status || "all"}
          onValueChange={(v) => setFilter("status", v)}
        >
          <SelectTrigger className="h-9 w-44 text-sm" data-testid="filter-status">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {(options?.statuses ?? []).map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={reset}
          className="h-9 gap-1.5"
          data-testid="filter-reset"
        >
          <X className="h-3.5 w-3.5" />
          Reset
        </Button>
      )}
    </div>
  );
}

import { Fragment, useMemo, useState } from "react";
import {
  useGetAnalyticsOverview,
  useGetAnalyticsByCategory,
  useGetAnalyticsByPhase,
  useGetAnalyticsByStatus,
  useListFeatures,
  getGetAnalyticsOverviewQueryKey,
  getGetAnalyticsByCategoryQueryKey,
  getGetAnalyticsByPhaseQueryKey,
  getGetAnalyticsByStatusQueryKey,
  getListFeaturesQueryKey,
  type GetAnalyticsOverviewParams,
} from "@workspace/api-client-react";
import {
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CheckCircle,
  Clock,
  Circle,
  Layers,
  TrendingUp,
  GitBranch,
  ArrowUpDown,
  Table as TableIcon,
  ChevronRight,
} from "lucide-react";
import { FilterBar } from "@/components/filter-bar";
import { useFilters } from "@/hooks/use-filters";
import { useProduct } from "@/lib/product-context";

const STATUS_COLORS: Record<string, string> = {
  Completed: "#047857",
  "In Progress": "#c2840a",
  "Not Started": "#64748b",
  Blocked: "#9f1239",
  "N/A": "#cbd5e1",
};

const FALLBACK_COLORS = ["#7c3aed", "#0891b2", "#db2777", "#65a30d", "#ea580c"];

function colorForStatus(status: string, index: number): string {
  return STATUS_COLORS[status] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

const STATUS_BADGE_COLORS: Record<string, string> = {
  Completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  "In Progress": "bg-amber-100 text-amber-900 border-amber-300",
  "Not Started": "bg-slate-100 text-slate-600 border-slate-200",
  Blocked: "bg-rose-100 text-rose-900 border-rose-300",
  "N/A": "bg-gray-100 text-gray-500 border-gray-200",
};

const PHASE_ORDER = ["Phase 0", "Phase 1", "Phase 2", "TBD", "N/A"];

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p
              className="mt-1 text-3xl font-bold tracking-tight"
              data-testid={`stat-${title.toLowerCase().replace(/\s+/g, "-")}`}
            >
              {value}
            </p>
            {subtitle && <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <div className={`rounded-lg p-2.5 ${color}`}>
            <Icon className="h-5 w-5 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function OverviewSection({ params }: { params: GetAnalyticsOverviewParams }) {
  const { data, isLoading } = useGetAnalyticsOverview(params, {
    query: { queryKey: getGetAnalyticsOverviewQueryKey(params) },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-24 mb-2" />
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <StatCard
        title="Total Features"
        value={data.total.toLocaleString()}
        icon={Layers}
        color="bg-primary"
        subtitle="Matching current filters"
      />
      <StatCard
        title="Completed"
        value={data.completed.toLocaleString()}
        subtitle={`${data.completedPercent}% of total`}
        icon={CheckCircle}
        color="bg-emerald-700"
      />
      <StatCard
        title="In Progress"
        value={data.inProgress.toLocaleString()}
        subtitle={
          data.total > 0
            ? `${Math.round((data.inProgress / data.total) * 1000) / 10}% of total`
            : "0% of total"
        }
        icon={Clock}
        color="bg-amber-600"
      />
      <StatCard
        title="Not Started"
        value={data.notStarted.toLocaleString()}
        subtitle={
          data.total > 0
            ? `${Math.round((data.notStarted / data.total) * 1000) / 10}% remaining`
            : "0% remaining"
        }
        icon={Circle}
        color="bg-slate-600"
      />
    </div>
  );
}

function StatusDonut({ params }: { params: GetAnalyticsOverviewParams }) {
  const { data, isLoading } = useGetAnalyticsByStatus(params, {
    query: { queryKey: getGetAnalyticsByStatusQueryKey(params) },
  });

  if (isLoading) return <Skeleton className="h-72 w-full" />;
  if (!data) return null;

  const pieData = data
    .filter((d) => d.count > 0)
    .map((d, i) => ({ name: d.status, value: d.count, color: colorForStatus(d.status, i) }));

  const RADIAN = Math.PI / 180;
  const renderPillLabel = ({
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    percent,
    name,
  }: {
    cx: number;
    cy: number;
    midAngle: number;
    innerRadius: number;
    outerRadius: number;
    percent: number;
    name: string;
  }) => {
    const radius = innerRadius + (outerRadius - innerRadius) / 2;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    const text = `${name} ${Math.round((percent ?? 0) * 100)}%`;
    const width = text.length * 6.4 + 16;
    const height = 22;
    return (
      <g>
        <rect
          x={x - width / 2}
          y={y - height / 2}
          width={width}
          height={height}
          rx={11}
          fill="white"
          stroke="hsl(var(--border))"
        />
        <text
          x={x}
          y={y}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={11}
          fontWeight={600}
          fill="hsl(var(--foreground))"
        >
          {text}
        </text>
      </g>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          Status Distribution
        </CardTitle>
      </CardHeader>
      <CardContent>
        {pieData.length === 0 ? (
          <div className="h-[260px] flex items-center justify-center text-sm text-muted-foreground">
            No features match the current filters.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={110}
                paddingAngle={2}
                dataKey="value"
                isAnimationActive={false}
                labelLine={false}
                label={renderPillLabel}
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number, name: string) => [value.toLocaleString(), name]}
                contentStyle={{
                  borderRadius: "8px",
                  border: "1px solid hsl(var(--border))",
                  fontSize: 12,
                }}
              />
              <Legend formatter={(value) => <span className="text-xs font-medium">{value}</span>} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

function PhaseTimeline({ params }: { params: GetAnalyticsOverviewParams }) {
  const { data, isLoading } = useGetAnalyticsByPhase(params, {
    query: { queryKey: getGetAnalyticsByPhaseQueryKey(params) },
  });

  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (!data) return null;

  const knownOrdered = PHASE_ORDER.map((phaseName) => {
    const found = data.find((d) => d.phase === phaseName);
    return (
      found ?? {
        phase: phaseName,
        total: 0,
        completed: 0,
        notStarted: 0,
        inProgress: 0,
        other: 0,
        completedPercent: 0,
      }
    );
  });
  const extras = data.filter((d) => !PHASE_ORDER.includes(d.phase));
  const ordered = [...knownOrdered, ...extras].filter((d) => d.total > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-primary" />
          {params.phase ? `Phase Progress — ${params.phase}` : "Phase Progress"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {ordered.length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No phase data for the current filters.
          </div>
        ) : (
          ordered.map((phase, phaseIndex) => {
            const completedPct = phase.completedPercent;
            const inProgressPct =
              phase.total > 0 ? Math.round((phase.inProgress / phase.total) * 1000) / 10 : 0;
            const remainingPct = Math.max(0, 100 - completedPct - inProgressPct);
            const phaseLabel = phase.phase?.trim() ? phase.phase : "Unspecified";
            return (
              <div key={`${phase.phase ?? "null"}-${phaseIndex}`} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{phaseLabel}</span>
                    <span className="text-xs text-muted-foreground">
                      {phase.total.toLocaleString()} features
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <span className="inline-block w-2 h-2 rounded-full bg-emerald-700" />
                      {phase.completed.toLocaleString()} completed
                    </span>
                    {phase.inProgress > 0 && (
                      <span className="flex items-center gap-1">
                        <span className="inline-block w-2 h-2 rounded-full bg-amber-600" />
                        {phase.inProgress} in progress
                      </span>
                    )}
                    <span className="font-semibold text-foreground">{completedPct}%</span>
                  </div>
                </div>
                <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-700 transition-all duration-500"
                    style={{ width: `${completedPct}%` }}
                  />
                  {inProgressPct > 0 && (
                    <div
                      className="h-full bg-amber-600 transition-all duration-500"
                      style={{ width: `${inProgressPct}%` }}
                    />
                  )}
                  <div
                    className="h-full bg-slate-400 transition-all duration-500"
                    style={{ width: `${remainingPct}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}

// Scope is either a single tracker or a whole product (the "All trackers" view).
type Scope = { trackerId: number } | { productId: number };

function CategoryFeatureRows({
  scope,
  category,
  phase,
  status,
  colSpan,
}: {
  scope: Scope;
  category: string;
  phase?: string;
  status?: string;
  colSpan: number;
}) {
  const listParams = {
    ...scope,
    category,
    phase: phase || undefined,
    status: status || undefined,
    pageSize: 200,
  };
  const { data, isLoading } = useListFeatures(listParams, {
    query: { queryKey: getListFeaturesQueryKey(listParams) },
  });

  const features = data?.data ?? [];

  return (
    <tr className="bg-muted/20">
      <td colSpan={colSpan} className="px-3 py-0">
        <div className="py-2 pl-6 pr-2">
          {isLoading ? (
            <div className="space-y-2 py-1">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : features.length === 0 ? (
            <p className="py-3 text-center text-xs text-muted-foreground">
              No requirements match the current filters in this category.
            </p>
          ) : (
            <div className="rounded-md border bg-background overflow-hidden">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b bg-muted/40">
                    <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-muted-foreground">
                      Requirement
                    </th>
                    <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-muted-foreground">
                      Module
                    </th>
                    <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-muted-foreground">
                      Phase
                    </th>
                    <th className="px-3 py-2 text-left font-semibold uppercase tracking-wide text-muted-foreground">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {features.map((f) => (
                    <tr key={f.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-3 py-2 font-medium text-foreground">{f.feature}</td>
                      <td className="px-3 py-2 text-muted-foreground">{f.module || "—"}</td>
                      <td className="px-3 py-2 text-muted-foreground">{f.phase || "—"}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            STATUS_BADGE_COLORS[f.status] ?? "bg-gray-100 text-gray-500 border-gray-200"
                          }`}
                        >
                          {f.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}

type CategorySortKey =
  | "category"
  | "total"
  | "completed"
  | "inProgress"
  | "notStarted"
  | "completedPercent";

function CategoryBreakdownTable({ params }: { params: GetAnalyticsOverviewParams }) {
  const { data, isLoading } = useGetAnalyticsByCategory(params, {
    query: { queryKey: getGetAnalyticsByCategoryQueryKey(params) },
  });

  const [sortKey, setSortKey] = useState<CategorySortKey>("category");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggleExpanded = (category: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });
  };

  const sorted = useMemo(() => {
    const rows = [...(data ?? [])];
    rows.sort((a, b) => {
      let cmp: number;
      if (sortKey === "category") {
        cmp = a.category.localeCompare(b.category);
      } else {
        cmp = (a[sortKey] as number) - (b[sortKey] as number);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [data, sortKey, sortDir]);

  const handleSort = (key: CategorySortKey) => {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "category" ? "asc" : "desc");
    }
  };

  const columns: { key: CategorySortKey; label: string; align: "left" | "right" }[] = [
    { key: "category", label: "Category", align: "left" },
    { key: "total", label: "Total", align: "right" },
    { key: "completed", label: "Completed", align: "right" },
    { key: "inProgress", label: "In Progress", align: "right" },
    { key: "notStarted", label: "Not Started", align: "right" },
    { key: "completedPercent", label: "% Complete", align: "right" },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TableIcon className="h-4 w-4 text-primary" />
          Category Breakdown
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-lg border overflow-auto">
          <table className="w-full text-sm" data-testid="table-category-breakdown">
            <thead>
              <tr className="border-b bg-muted/50">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground ${
                      col.align === "right" ? "text-right" : "text-left"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-foreground transition-colors ${
                        col.align === "right" ? "flex-row-reverse" : ""
                      }`}
                      data-testid={`sort-${col.key}`}
                    >
                      {col.label}
                      <ArrowUpDown
                        className={`h-3 w-3 ${sortKey === col.key ? "text-foreground" : "opacity-40"}`}
                      />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i}>
                    {columns.map((c) => (
                      <td key={c.key} className="px-3 py-2.5">
                        <Skeleton className="h-4 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : sorted.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-4 py-10 text-center text-muted-foreground text-sm"
                  >
                    No category data for the current filters.
                  </td>
                </tr>
              ) : (
                sorted.map((m) => {
                  const isExpanded = expanded.has(m.category);
                  return (
                    <Fragment key={m.category}>
                      <tr
                        onClick={() => toggleExpanded(m.category)}
                        className="cursor-pointer hover:bg-muted/30 transition-colors"
                        data-testid={`row-category-${m.category}`}
                      >
                        <td className="px-3 py-2 font-medium">
                          <span className="flex items-center gap-1.5">
                            <ChevronRight
                              className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${
                                isExpanded ? "rotate-90" : ""
                              }`}
                            />
                            {m.category}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{m.total.toLocaleString()}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-emerald-700">
                          {m.completed.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-amber-600">
                          {m.inProgress.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                          {m.notStarted.toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full bg-emerald-700"
                                style={{ width: `${m.completedPercent}%` }}
                              />
                            </div>
                            <span className="tabular-nums font-medium w-12 text-right">
                              {m.completedPercent}%
                            </span>
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <CategoryFeatureRows
                          scope={
                            params.productId != null
                              ? { productId: params.productId }
                              : { trackerId: params.trackerId as number }
                          }
                          category={m.category}
                          phase={params.phase}
                          status={params.status}
                          colSpan={columns.length}
                        />
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { filters } = useFilters();
  const { trackerId, productId, isAllTrackers } = useProduct();

  const params = useMemo<GetAnalyticsOverviewParams>(
    () => ({
      ...(isAllTrackers ? { productId } : { trackerId }),
      category: filters.category || undefined,
      phase: filters.phase || undefined,
      status: filters.status || undefined,
    }),
    [isAllTrackers, productId, trackerId, filters.category, filters.phase, filters.status]
  );

  return (
    <div className="space-y-6" data-testid="page-dashboard">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Executive Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Requirements progress across categories, phases and statuses
        </p>
      </div>

      <FilterBar show={["category", "phase", "status"]} />

      <OverviewSection params={params} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StatusDonut params={params} />
        <PhaseTimeline params={params} />
      </div>

      <CategoryBreakdownTable params={params} />
    </div>
  );
}

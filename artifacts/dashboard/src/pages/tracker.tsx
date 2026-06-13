import { useState, useMemo, useEffect, useRef } from "react";
import {
  useListFeatures,
  useGetFilterOptions,
  useListTeamMembers,
  useListCustomColumns,
  useCreateFeature,
  useUpdateFeatureStatus,
  useUpdateFeature,
  useAssignFeature,
  useUnassignFeature,
  useDeleteFeature,
  useBulkDeleteFeatures,
  useDeleteCustomColumn,
  getListFeaturesQueryKey,
  getGetFilterOptionsQueryKey,
  getListTeamMembersQueryKey,
  getListCustomColumnsQueryKey,
  getGetAnalyticsOverviewQueryKey,
  getGetAnalyticsByCategoryQueryKey,
  getGetAnalyticsByPhaseQueryKey,
  getGetAnalyticsByStatusQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/use-debounce";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { useProduct } from "@/lib/product-context";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  SlidersHorizontal,
  Columns3,
  Trash2,
  Plus,
} from "lucide-react";
import { useFilters } from "@/hooks/use-filters";

// Canonical status set offered in the editor. Unknown values coming from import
// are still displayed (and selectable until changed) but render in a neutral chip.
const STATUS_OPTIONS = ["Not Started", "In Progress", "Completed", "Blocked", "N/A"];

const STATUS_COLORS: Record<string, string> = {
  Completed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  "In Progress": "bg-amber-100 text-amber-900 border-amber-300",
  "Not Started": "bg-slate-100 text-slate-600 border-slate-200",
  Blocked: "bg-rose-100 text-rose-900 border-rose-300",
  "N/A": "bg-gray-100 text-gray-500 border-gray-200",
};

// Core (non-status, non-custom) columns that can be hidden/shown. Feature and
// Status are always visible.
const CORE_COLUMNS = [
  { key: "category", label: "Category" },
  { key: "module", label: "Module" },
  { key: "description", label: "Description" },
  { key: "phase", label: "Phase" },
  { key: "priority", label: "Priority" },
  { key: "owner", label: "Owner" },
  { key: "release", label: "Release" },
  { key: "notes", label: "Notes" },
  { key: "assignee", label: "Assignee" },
];

function StatusSelect({
  featureId,
  currentStatus,
}: {
  featureId: number;
  currentStatus: string;
}) {
  const queryClient = useQueryClient();
  const updateStatus = useUpdateFeatureStatus();
  const { trackerId } = useProduct();

  const handleChange = (newStatus: string) => {
    updateStatus.mutate(
      { id: featureId, data: { status: newStatus }, params: { trackerId } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListFeaturesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetFilterOptionsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAnalyticsOverviewQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAnalyticsByCategoryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAnalyticsByPhaseQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAnalyticsByStatusQueryKey() });
        },
      }
    );
  };

  const options = STATUS_OPTIONS.includes(currentStatus)
    ? STATUS_OPTIONS
    : [currentStatus, ...STATUS_OPTIONS];

  return (
    <Select value={currentStatus} onValueChange={handleChange}>
      <SelectTrigger
        className={`h-7 text-xs w-32 border font-medium ${STATUS_COLORS[currentStatus] ?? "bg-gray-100"}`}
        data-testid={`status-select-${featureId}`}
      >
        <SelectValue>{currentStatus}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((val) => (
          <SelectItem key={val} value={val} className="text-xs">
            {val}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function AssigneeSelect({
  featureId,
  currentAssigneeId,
  teamMembers,
}: {
  featureId: number;
  currentAssigneeId: number | null;
  teamMembers: Array<{ id: number; name: string }>;
}) {
  const queryClient = useQueryClient();
  const assignFeature = useAssignFeature();
  const unassignFeature = useUnassignFeature();
  const { trackerId } = useProduct();

  const handleChange = (val: string) => {
    if (val === "none") {
      unassignFeature.mutate(
        { id: featureId, params: { trackerId } },
        {
          onSuccess: () => queryClient.invalidateQueries({ queryKey: getListFeaturesQueryKey() }),
        }
      );
    } else {
      assignFeature.mutate(
        { id: featureId, data: { assigneeId: parseInt(val, 10) }, params: { trackerId } },
        {
          onSuccess: () => queryClient.invalidateQueries({ queryKey: getListFeaturesQueryKey() }),
        }
      );
    }
  };

  return (
    <Select value={currentAssigneeId?.toString() ?? "none"} onValueChange={handleChange}>
      <SelectTrigger
        className="h-7 text-xs w-28 truncate"
        data-testid={`assignee-select-${featureId}`}
      >
        <SelectValue placeholder="Unassigned">
          {currentAssigneeId
            ? teamMembers.find((m) => m.id === currentAssigneeId)?.name ?? "Assigned"
            : "Unassigned"}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none" className="text-xs text-muted-foreground">
          Unassigned
        </SelectItem>
        {teamMembers.map((m) => (
          <SelectItem key={m.id} value={m.id.toString()} className="text-xs">
            {m.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const PRIORITY_OPTIONS = ["P0", "P1", "P2", "P3"];

function useFeatureFieldInvalidation() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: getListFeaturesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetFilterOptionsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAnalyticsOverviewQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAnalyticsByCategoryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAnalyticsByPhaseQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAnalyticsByStatusQueryKey() });
  };
}

function PrioritySelect({
  featureId,
  currentPriority,
}: {
  featureId: number;
  currentPriority: string | null | undefined;
}) {
  const updateFeature = useUpdateFeature();
  const invalidate = useFeatureFieldInvalidation();
  const { toast } = useToast();
  const { trackerId } = useProduct();

  const handleChange = (val: string) => {
    const next = val === "none" ? null : val;
    if (next === (currentPriority ?? null)) return;
    updateFeature.mutate(
      { id: featureId, data: { priority: next }, params: { trackerId } },
      {
        onSuccess: invalidate,
        onError: () =>
          toast({ title: "Update failed", description: "Could not update priority.", variant: "destructive" }),
      }
    );
  };

  const base = currentPriority && !PRIORITY_OPTIONS.includes(currentPriority)
    ? [currentPriority, ...PRIORITY_OPTIONS]
    : PRIORITY_OPTIONS;

  return (
    <Select value={currentPriority ?? "none"} onValueChange={handleChange}>
      <SelectTrigger
        className="h-7 text-xs w-20 border"
        data-testid={`priority-select-${featureId}`}
      >
        <SelectValue placeholder="—">{currentPriority ?? "—"}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none" className="text-xs text-muted-foreground">—</SelectItem>
        {base.map((val) => (
          <SelectItem key={val} value={val} className="text-xs">
            {val}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function PhaseSelect({
  featureId,
  currentPhase,
  phaseOptions,
}: {
  featureId: number;
  currentPhase: string;
  phaseOptions: string[];
}) {
  const updateFeature = useUpdateFeature();
  const invalidate = useFeatureFieldInvalidation();
  const { toast } = useToast();
  const { trackerId } = useProduct();

  const handleChange = (val: string) => {
    if (val === currentPhase) return;
    updateFeature.mutate(
      { id: featureId, data: { phase: val }, params: { trackerId } },
      {
        onSuccess: invalidate,
        onError: () =>
          toast({ title: "Update failed", description: "Could not update phase.", variant: "destructive" }),
      }
    );
  };

  const options = Array.from(
    new Set([...(phaseOptions ?? []), currentPhase].filter(Boolean))
  );

  return (
    <Select value={currentPhase} onValueChange={handleChange}>
      <SelectTrigger
        className="h-7 text-xs w-24 border"
        data-testid={`phase-select-${featureId}`}
      >
        <SelectValue>{currentPhase || "—"}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((p) => (
          <SelectItem key={p} value={p} className="text-xs">
            {p}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function EditableText({
  featureId,
  field,
  value,
  placeholder,
  multiline = false,
  className = "",
}: {
  featureId: number;
  field: "description" | "notes" | "release";
  value: string | null | undefined;
  placeholder?: string;
  multiline?: boolean;
  className?: string;
}) {
  const updateFeature = useUpdateFeature();
  const invalidate = useFeatureFieldInvalidation();
  const { toast } = useToast();
  const { trackerId } = useProduct();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value ?? "");
  const doneRef = useRef(false);

  useEffect(() => {
    if (!editing) setDraft(value ?? "");
  }, [value, editing]);

  const startEditing = () => {
    doneRef.current = false;
    setEditing(true);
  };

  const commit = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setEditing(false);
    const next = draft.trim();
    if (next === (value ?? "")) return;
    updateFeature.mutate(
      { id: featureId, data: { [field]: next === "" ? null : next }, params: { trackerId } },
      {
        onSuccess: invalidate,
        onError: () => {
          toast({ title: "Update failed", description: "Your change was not saved.", variant: "destructive" });
          doneRef.current = false;
          setEditing(true);
        },
      }
    );
  };

  const cancel = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setDraft(value ?? "");
    setEditing(false);
  };

  if (editing) {
    if (multiline) {
      return (
        <textarea
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              commit();
            }
            if (e.key === "Escape") {
              e.preventDefault();
              cancel();
            }
          }}
          rows={3}
          className="w-full text-xs border rounded px-2 py-1 resize-y bg-background focus:outline-none focus:ring-1 focus:ring-ring"
          data-testid={`edit-${field}-${featureId}`}
        />
      );
    }
    return (
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
          if (e.key === "Escape") {
            e.preventDefault();
            cancel();
          }
        }}
        className="w-full text-xs border rounded px-2 py-1 bg-background focus:outline-none focus:ring-1 focus:ring-ring"
        data-testid={`edit-${field}-${featureId}`}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={startEditing}
      className={`w-full text-left text-xs hover:bg-muted/60 rounded px-1 py-0.5 -mx-1 transition-colors ${value ? "" : "text-muted-foreground/60"} ${className}`}
      data-testid={`editable-${field}-${featureId}`}
      title="Click to edit"
    >
      {value || placeholder || "—"}
    </button>
  );
}

// Wraps a wide table in a scroll container and adds a second horizontal
// scrollbar pinned above it, kept in sync with the table's own scroll so users
// can scroll sideways without first scrolling to the bottom of a long list.
function DualScrollTable({ children }: { children: React.ReactNode }) {
  const topRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const syncingFrom = useRef<"top" | "body" | null>(null);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const body = bodyRef.current;
    const spacer = spacerRef.current;
    if (!body || !spacer) return;

    const measure = () => {
      const sw = body.scrollWidth;
      spacer.style.width = `${sw}px`;
      setOverflowing(sw - body.clientWidth > 1);
    };
    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(body);
    const table = body.firstElementChild;
    if (table) ro.observe(table);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const handleTopScroll = () => {
    if (syncingFrom.current === "body") return;
    const top = topRef.current;
    const body = bodyRef.current;
    if (!top || !body) return;
    syncingFrom.current = "top";
    body.scrollLeft = top.scrollLeft;
    requestAnimationFrame(() => {
      syncingFrom.current = null;
    });
  };

  const handleBodyScroll = () => {
    if (syncingFrom.current === "top") return;
    const top = topRef.current;
    const body = bodyRef.current;
    if (!top || !body) return;
    syncingFrom.current = "body";
    top.scrollLeft = body.scrollLeft;
    requestAnimationFrame(() => {
      syncingFrom.current = null;
    });
  };

  return (
    <div className="space-y-1">
      <div
        ref={topRef}
        onScroll={handleTopScroll}
        aria-hidden="true"
        className={`overflow-x-auto ${overflowing ? "" : "hidden"}`}
      >
        <div ref={spacerRef} style={{ height: 1 }} />
      </div>
      <div
        ref={bodyRef}
        onScroll={handleBodyScroll}
        className="rounded-lg border overflow-auto bg-card"
      >
        {children}
      </div>
    </div>
  );
}

const EMPTY_FORM = {
  feature: "",
  category: "",
  module: "",
  description: "",
  phase: "TBD",
  priority: "",
  owner: "",
  status: "Not Started",
  release: "",
  notes: "",
};

function AddRequirementDialog({
  open,
  onOpenChange,
  trackerId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trackerId: number;
  onCreated: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const createFeature = useCreateFeature();

  const setField = (key: keyof typeof EMPTY_FORM, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const trimmedFeature = form.feature.trim();
  const canSubmit = trimmedFeature.length > 0 && !createFeature.isPending;

  // Reset the form whenever the dialog is opened fresh.
  useEffect(() => {
    if (open) setForm({ ...EMPTY_FORM });
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    createFeature.mutate(
      {
        params: { trackerId },
        data: {
          feature: trimmedFeature,
          category: form.category.trim(),
          module: form.module.trim(),
          description: form.description.trim() || null,
          phase: form.phase.trim() || "TBD",
          priority: form.priority.trim() || null,
          owner: form.owner.trim() || null,
          status: form.status.trim() || "Not Started",
          release: form.release.trim() || null,
          notes: form.notes.trim() || null,
        },
      },
      {
        onSuccess: () => {
          onCreated();
          onOpenChange(false);
          toast({ title: "Requirement added" });
        },
        onError: () => {
          toast({
            title: "Could not add requirement",
            description: "Something went wrong. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add requirement</DialogTitle>
          <DialogDescription>
            Add a single requirement to this tracker. Only the feature name is required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="add-feature">
              Feature <span className="text-destructive">*</span>
            </Label>
            <Input
              id="add-feature"
              value={form.feature}
              onChange={(e) => setField("feature", e.target.value)}
              placeholder="e.g. Two-factor authentication"
              autoFocus
              data-testid="input-add-feature"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="add-category">Category</Label>
              <Input
                id="add-category"
                value={form.category}
                onChange={(e) => setField("category", e.target.value)}
                data-testid="input-add-category"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="add-module">Module</Label>
              <Input
                id="add-module"
                value={form.module}
                onChange={(e) => setField("module", e.target.value)}
                data-testid="input-add-module"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="add-description">Description</Label>
            <Textarea
              id="add-description"
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              rows={3}
              data-testid="input-add-description"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="add-status">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setField("status", v)}
              >
                <SelectTrigger id="add-status" data-testid="select-add-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="add-phase">Phase</Label>
              <Input
                id="add-phase"
                value={form.phase}
                onChange={(e) => setField("phase", e.target.value)}
                data-testid="input-add-phase"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="add-priority">Priority</Label>
              <Input
                id="add-priority"
                value={form.priority}
                onChange={(e) => setField("priority", e.target.value)}
                data-testid="input-add-priority"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="add-owner">Owner</Label>
              <Input
                id="add-owner"
                value={form.owner}
                onChange={(e) => setField("owner", e.target.value)}
                data-testid="input-add-owner"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="add-release">Release</Label>
              <Input
                id="add-release"
                value={form.release}
                onChange={(e) => setField("release", e.target.value)}
                data-testid="input-add-release"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="add-notes">Notes</Label>
              <Input
                id="add-notes"
                value={form.notes}
                onChange={(e) => setField("notes", e.target.value)}
                data-testid="input-add-notes"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              data-testid="button-cancel-add"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit} data-testid="button-submit-add">
              {createFeature.isPending ? "Adding..." : "Add requirement"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function TrackerPage() {
  const { user } = useAuth();
  const isSuperadmin = user?.role === "superadmin";
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { productId, trackerId, trackers, isAllTrackers } = useProduct();

  // The combined "All trackers" view is read-only and aggregates every tracker
  // in the current product.
  const readOnly = isAllTrackers;
  const showSelection = isSuperadmin && !readOnly;
  const showRowDelete = isSuperadmin && !readOnly;

  // Within All mode, an optional Tracker filter narrows the combined list to a
  // single tracker (still read-only). Empty = all trackers in the product.
  const [trackerFilter, setTrackerFilter] = useState<string>("");

  const { filters, setFilter, toggleHiddenColumn } = useFilters();
  const phase = filters.phase;
  const category = filters.category;
  const status = filters.status;
  const hiddenColumns = filters.hiddenColumns;
  const isColHidden = (key: string) => hiddenColumns.includes(key);

  const [module, setModule] = useState<string>("");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 50;

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [featureToDelete, setFeatureToDelete] = useState<{ id: number; name: string } | null>(
    null
  );
  const [columnToDelete, setColumnToDelete] = useState<{ name: string; label: string } | null>(
    null
  );
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  // Clear a stale Tracker filter whenever the product, its trackers, or the
  // mode changes. Without this, a filter selected in one product could leak
  // into another product's combined view after switching scope.
  useEffect(() => {
    if (trackerFilter && !trackers.some((t) => String(t.id) === trackerFilter)) {
      setTrackerFilter("");
    }
  }, [trackers, trackerFilter, isAllTrackers]);

  // Scope for the feature list. In All mode an optional Tracker filter can
  // narrow to a single tracker; otherwise the whole product is aggregated.
  // The filter is only honored when it points at a tracker that belongs to the
  // current product, so stale state can never query outside the product scope.
  const scopeParam = useMemo(() => {
    if (!readOnly) return { trackerId };
    const filterId =
      trackerFilter && trackers.some((t) => String(t.id) === trackerFilter)
        ? Number(trackerFilter)
        : null;
    return filterId !== null ? { trackerId: filterId } : { productId };
  }, [readOnly, trackerFilter, trackers, productId, trackerId]);

  const queryParams = useMemo(
    () => ({
      ...scopeParam,
      category: category || undefined,
      module: module || undefined,
      phase: phase || undefined,
      status: status || undefined,
      assigneeId: assigneeFilter ? parseInt(assigneeFilter, 10) : undefined,
      search: debouncedSearch || undefined,
      page,
      pageSize: PAGE_SIZE,
    }),
    [scopeParam, category, module, phase, status, assigneeFilter, debouncedSearch, page]
  );

  const { data: featuresData, isLoading: featuresLoading } = useListFeatures(queryParams, {
    query: { queryKey: getListFeaturesQueryKey(queryParams) },
  });

  // Filter options stay product-wide in All mode so the dropdowns list every
  // value across trackers regardless of the Tracker filter.
  const filterOptionsParams = readOnly ? { productId } : { trackerId };
  const { data: filterOptions } = useGetFilterOptions(filterOptionsParams, {
    query: { queryKey: getGetFilterOptionsQueryKey(filterOptionsParams) },
  });

  const teamParams = { productId };
  const { data: teamMembers } = useListTeamMembers(teamParams, {
    query: { queryKey: getListTeamMembersQueryKey(teamParams) },
  });

  const customColumnsParams = { trackerId };
  const { data: customColumns } = useListCustomColumns(customColumnsParams, {
    query: {
      queryKey: getListCustomColumnsQueryKey(customColumnsParams),
      // Custom columns are tracker-specific, so they are not shown in the
      // combined All-trackers view.
      enabled: !readOnly,
    },
  });

  const allCustomColumns = readOnly ? [] : customColumns ?? [];
  const visibleCustomColumns = allCustomColumns.filter(
    (c) => !isColHidden(`custom:${c.name}`)
  );

  const deleteFeature = useDeleteFeature();
  const bulkDeleteFeatures = useBulkDeleteFeatures();
  const deleteCustomColumn = useDeleteCustomColumn();

  const invalidateFeatureData = () => {
    queryClient.invalidateQueries({ queryKey: getListFeaturesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetFilterOptionsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAnalyticsOverviewQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAnalyticsByCategoryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAnalyticsByPhaseQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAnalyticsByStatusQueryKey() });
  };

  const handleDeleteFeature = () => {
    if (!featureToDelete) return;
    deleteFeature.mutate(
      { id: featureToDelete.id, params: { trackerId } },
      {
        onSuccess: () => {
          invalidateFeatureData();
          setFeatureToDelete(null);
        },
      }
    );
  };

  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    bulkDeleteFeatures.mutate(
      { params: { trackerId }, data: { ids: Array.from(selectedIds) } },
      {
        onSuccess: () => {
          invalidateFeatureData();
          setSelectedIds(new Set());
          setBulkDeleteOpen(false);
        },
        onError: () => {
          toast({
            title: "Could not delete requirements",
            description: "Something went wrong. Please try again.",
            variant: "destructive",
          });
        },
      }
    );
  };

  const handleDeleteColumn = () => {
    if (!columnToDelete) return;
    deleteCustomColumn.mutate(
      { params: { name: columnToDelete.name, trackerId } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCustomColumnsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListFeaturesQueryKey() });
          setColumnToDelete(null);
        },
      }
    );
  };

  const resetFilters = () => {
    setModule("");
    setFilter("category", "");
    setFilter("phase", "");
    setFilter("status", "");
    setAssigneeFilter("");
    setSearch("");
    setPage(1);
  };

  const hasFilters = category || module || phase || status || assigneeFilter || search;

  const features = featuresData?.data ?? [];
  const total = featuresData?.total ?? 0;
  const totalPages = featuresData?.totalPages ?? 1;

  const leftKeys = ["category", "module", "feature", "description", "phase", "priority", "owner"];
  const visibleLeftCount = leftKeys.filter(
    (k) => k === "feature" || !isColHidden(k)
  ).length;
  const rightKeys = ["release", "notes"];
  const visibleRightCount = rightKeys.filter((k) => !isColHidden(k)).length;
  const colCount =
    (showSelection ? 1 : 0) + // selection checkbox
    (readOnly ? 1 : 0) + // tracker column
    visibleLeftCount +
    1 + // status (always visible)
    visibleRightCount +
    visibleCustomColumns.length +
    (isColHidden("assignee") ? 0 : 1) +
    (showRowDelete ? 1 : 0);

  const hiddenColumnCount = hiddenColumns.length;

  // Selection is scoped to the rows currently shown; reset it whenever the
  // visible set changes (filters, search, page, scope, or tracker filter).
  useEffect(() => {
    setSelectedIds(new Set());
  }, [
    scopeParam,
    category,
    module,
    phase,
    status,
    assigneeFilter,
    debouncedSearch,
    page,
  ]);

  const pageFeatureIds = features.map((f) => f.id);
  const selectedOnPageCount = pageFeatureIds.filter((id) => selectedIds.has(id)).length;
  const allOnPageSelected =
    pageFeatureIds.length > 0 && selectedOnPageCount === pageFeatureIds.length;
  const headerCheckboxState: boolean | "indeterminate" = allOnPageSelected
    ? true
    : selectedOnPageCount > 0
      ? "indeterminate"
      : false;

  const toggleSelectAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        for (const id of pageFeatureIds) next.delete(id);
      } else {
        for (const id of pageFeatureIds) next.add(id);
      }
      return next;
    });
  };

  const toggleSelectOne = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-4" data-testid="page-tracker">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Requirements Tracker</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {featuresLoading
              ? "Loading..."
              : readOnly
                ? `${total.toLocaleString()} features across all trackers · read-only`
                : `${total.toLocaleString()} features`}
          </p>
        </div>
        {!readOnly && (
          <Button
            size="sm"
            className="h-9 gap-1.5"
            onClick={() => setIsAddOpen(true)}
            data-testid="button-add-requirement"
          >
            <Plus className="h-4 w-4" />
            Add requirement
          </Button>
        )}
      </div>

      {!readOnly && (
        <AddRequirementDialog
          open={isAddOpen}
          onOpenChange={setIsAddOpen}
          trackerId={trackerId}
          onCreated={invalidateFeatureData}
        />
      )}

      <div className="flex flex-wrap gap-3 items-center p-4 bg-card border rounded-lg">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search features or descriptions..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-8 h-9 text-sm"
            data-testid="input-search"
          />
        </div>

        {readOnly && (
          <Select
            value={trackerFilter || "all"}
            onValueChange={(v) => { setTrackerFilter(v === "all" ? "" : v); setPage(1); }}
          >
            <SelectTrigger className="h-9 w-48 text-sm" data-testid="select-tracker-filter">
              <SelectValue placeholder="All Trackers" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Trackers</SelectItem>
              {trackers.map((t) => (
                <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select value={category || "all"} onValueChange={(v) => { setFilter("category", v); setPage(1); }}>
          <SelectTrigger className="h-9 w-48 text-sm" data-testid="select-category">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {filterOptions?.categories?.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={module || "all"} onValueChange={(v) => { setModule(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="h-9 w-44 text-sm" data-testid="select-module">
            <SelectValue placeholder="All Modules" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Modules</SelectItem>
            {filterOptions?.modules?.map((m) => (
              <SelectItem key={m} value={m}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={phase || "all"} onValueChange={(v) => { setFilter("phase", v); setPage(1); }}>
          <SelectTrigger className="h-9 w-32 text-sm" data-testid="select-phase">
            <SelectValue placeholder="All Phases" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Phases</SelectItem>
            {filterOptions?.phases?.map((p) => (
              <SelectItem key={p} value={p}>{p}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={status || "all"} onValueChange={(v) => { setFilter("status", v); setPage(1); }}>
          <SelectTrigger className="h-9 w-40 text-sm" data-testid="select-status">
            <SelectValue placeholder="Any Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any Status</SelectItem>
            {filterOptions?.statuses?.map((s) => (
              <SelectItem key={s} value={s}>{s}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={assigneeFilter || "all"} onValueChange={(v) => { setAssigneeFilter(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="h-9 w-36 text-sm" data-testid="select-assignee-filter">
            <SelectValue placeholder="Any Assignee" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any Assignee</SelectItem>
            {(teamMembers ?? []).map((m) => (
              <SelectItem key={m.id} value={m.id.toString()}>{m.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {!readOnly && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              data-testid="button-column-visibility"
            >
              <Columns3 className="h-3.5 w-3.5" />
              Columns
              {hiddenColumnCount > 0 && (
                <Badge variant="secondary" className="ml-1 h-4 px-1.5 text-[10px]">
                  {hiddenColumnCount} hidden
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel>Columns</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {CORE_COLUMNS.map((col) => (
              <DropdownMenuCheckboxItem
                key={col.key}
                checked={!isColHidden(col.key)}
                onCheckedChange={() => toggleHiddenColumn(col.key)}
                onSelect={(e) => e.preventDefault()}
                data-testid={`toggle-column-${col.key}`}
              >
                {col.label}
              </DropdownMenuCheckboxItem>
            ))}

            {allCustomColumns.length > 0 && (
              <>
                <DropdownMenuLabel>Custom columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {allCustomColumns.map((col) => (
                  <DropdownMenuCheckboxItem
                    key={col.name}
                    checked={!isColHidden(`custom:${col.name}`)}
                    onCheckedChange={() => toggleHiddenColumn(`custom:${col.name}`)}
                    onSelect={(e) => e.preventDefault()}
                    data-testid={`toggle-custom-${col.name}`}
                  >
                    {col.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        )}

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            className="h-9 gap-1.5"
            data-testid="button-reset-filters"
          >
            <X className="h-3.5 w-3.5" />
            Reset
          </Button>
        )}

        <div className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Page {page} / {totalPages}</span>
        </div>
      </div>

      {showSelection && selectedIds.size > 0 && (
        <div
          className="flex items-center gap-3 px-4 py-2.5 bg-muted/60 border rounded-lg"
          data-testid="bulk-action-bar"
        >
          <span className="text-sm font-medium" data-testid="text-selected-count">
            {selectedIds.size} selected
          </span>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-8"
              onClick={() => setSelectedIds(new Set())}
              data-testid="button-clear-selection"
            >
              Clear
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="h-8 gap-1.5"
              onClick={() => setBulkDeleteOpen(true)}
              data-testid="button-bulk-delete"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        </div>
      )}

      <DualScrollTable>
        <table className="w-full text-sm min-w-[1280px]">
          <thead>
            <tr className="border-b bg-muted/50">
              {showSelection && (
                <th className="sticky top-0 px-3 py-2.5 w-10 text-left">
                  <Checkbox
                    checked={headerCheckboxState}
                    onCheckedChange={toggleSelectAll}
                    disabled={pageFeatureIds.length === 0}
                    aria-label="Select all rows on this page"
                    data-testid="checkbox-select-all"
                  />
                </th>
              )}
              {readOnly && (
                <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground min-w-[140px]">Tracker</th>
              )}
              {!isColHidden("category") && (
                <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground min-w-[140px]">Category</th>
              )}
              {!isColHidden("module") && (
                <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground min-w-[140px]">Module</th>
              )}
              <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground">Feature</th>
              {!isColHidden("description") && (
                <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground min-w-[240px]">Description</th>
              )}
              {!isColHidden("phase") && (
                <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground w-20">Phase</th>
              )}
              {!isColHidden("priority") && (
                <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground w-24">Priority</th>
              )}
              {!isColHidden("owner") && (
                <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground w-28">Owner</th>
              )}
              <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground w-32">Status</th>
              {!isColHidden("release") && (
                <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground w-24">Release</th>
              )}
              {!isColHidden("notes") && (
                <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground w-40">Notes</th>
              )}
              {visibleCustomColumns.map((col) => (
                <th
                  key={col.name}
                  className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground w-32"
                >
                  <div className="flex items-center gap-1">
                    <span className="truncate" title={col.label}>{col.label}</span>
                    {isSuperadmin && (
                      <button
                        type="button"
                        onClick={() => setColumnToDelete({ name: col.name, label: col.label })}
                        className="text-muted-foreground/60 hover:text-destructive shrink-0"
                        title={`Delete column "${col.label}"`}
                        data-testid={`delete-custom-${col.name}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              {!isColHidden("assignee") && (
                <th className="sticky top-0 text-left px-3 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground w-28">Assignee</th>
              )}
              {showRowDelete && (
                <th className="sticky top-0 text-center px-2 py-2.5 font-semibold text-xs uppercase tracking-wide text-muted-foreground w-12"></th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y">
            {featuresLoading ? (
              [...Array(10)].map((_, i) => (
                <tr key={i}>
                  {[...Array(colCount)].map((_, j) => (
                    <td key={j} className="px-3 py-2.5">
                      <Skeleton className="h-4 w-full" />
                    </td>
                  ))}
                </tr>
              ))
            ) : features.length === 0 ? (
              <tr>
                <td
                  colSpan={colCount}
                  className="px-4 py-12 text-center text-muted-foreground text-sm"
                >
                  No features match the current filters.
                </td>
              </tr>
            ) : (
              features.map((feature) => {
                const customValues = feature.customValues ?? {};
                return (
                  <tr
                    key={feature.id}
                    className={`hover:bg-muted/30 transition-colors ${
                      selectedIds.has(feature.id) ? "bg-muted/40" : ""
                    }`}
                    data-testid={`row-feature-${feature.id}`}
                  >
                    {showSelection && (
                      <td className="px-3 py-2 align-top">
                        <Checkbox
                          checked={selectedIds.has(feature.id)}
                          onCheckedChange={() => toggleSelectOne(feature.id)}
                          aria-label={`Select ${feature.feature}`}
                          data-testid={`checkbox-feature-${feature.id}`}
                        />
                      </td>
                    )}
                    {readOnly && (
                      <td
                        className="px-3 py-2 text-xs font-medium align-top whitespace-normal break-words min-w-[140px] max-w-[180px]"
                        title={feature.trackerName ?? ""}
                        data-testid={`cell-tracker-${feature.id}`}
                      >
                        {feature.trackerName || "—"}
                      </td>
                    )}
                    {!isColHidden("category") && (
                      <td className="px-3 py-2 text-xs font-medium align-top whitespace-normal break-words min-w-[140px] max-w-[180px]" title={feature.category}>
                        {feature.category || "—"}
                      </td>
                    )}
                    {!isColHidden("module") && (
                      <td className="px-3 py-2 text-xs text-muted-foreground align-top whitespace-normal break-words min-w-[140px] max-w-[180px]" title={feature.module}>
                        {feature.module || "—"}
                      </td>
                    )}
                    <td className="px-3 py-2 text-xs truncate max-w-[240px]" title={feature.feature}>
                      {feature.feature}
                    </td>
                    {!isColHidden("description") && (
                      <td className="px-3 py-2 text-xs text-muted-foreground align-top min-w-[240px] max-w-[360px]">
                        {readOnly ? (
                          <span className="whitespace-pre-wrap break-words">
                            {feature.description || "—"}
                          </span>
                        ) : (
                          <EditableText
                            featureId={feature.id}
                            field="description"
                            value={feature.description}
                            placeholder="Add description"
                            multiline
                            className="whitespace-pre-wrap break-words"
                          />
                        )}
                      </td>
                    )}
                    {!isColHidden("phase") && (
                      <td className="px-3 py-2">
                        {readOnly ? (
                          <span className="text-xs text-muted-foreground">
                            {feature.phase || "—"}
                          </span>
                        ) : (
                          <PhaseSelect
                            featureId={feature.id}
                            currentPhase={feature.phase}
                            phaseOptions={filterOptions?.phases ?? []}
                          />
                        )}
                      </td>
                    )}
                    {!isColHidden("priority") && (
                      <td className="px-3 py-2">
                        {readOnly ? (
                          <span className="text-xs text-muted-foreground">
                            {feature.priority || "—"}
                          </span>
                        ) : (
                          <PrioritySelect featureId={feature.id} currentPriority={feature.priority} />
                        )}
                      </td>
                    )}
                    {!isColHidden("owner") && (
                      <td className="px-3 py-2 text-xs text-muted-foreground truncate max-w-[112px]" title={feature.owner ?? ""}>
                        {feature.owner || "—"}
                      </td>
                    )}
                    <td className="px-3 py-2">
                      {readOnly ? (
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            STATUS_COLORS[feature.status] ?? "bg-gray-100 text-gray-500 border-gray-200"
                          }`}
                        >
                          {feature.status}
                        </span>
                      ) : (
                        <StatusSelect featureId={feature.id} currentStatus={feature.status} />
                      )}
                    </td>
                    {!isColHidden("release") && (
                      <td className="px-3 py-2 text-xs text-muted-foreground align-top w-28">
                        {readOnly ? (
                          <span>{feature.release || "—"}</span>
                        ) : (
                          <EditableText
                            featureId={feature.id}
                            field="release"
                            value={feature.release}
                            placeholder="Set release"
                          />
                        )}
                      </td>
                    )}
                    {!isColHidden("notes") && (
                      <td className="px-3 py-2 text-xs text-muted-foreground align-top min-w-[160px] max-w-[280px]">
                        {readOnly ? (
                          <span className="whitespace-pre-wrap break-words">
                            {feature.notes || "—"}
                          </span>
                        ) : (
                          <EditableText
                            featureId={feature.id}
                            field="notes"
                            value={feature.notes}
                            placeholder="Add notes"
                            multiline
                            className="whitespace-pre-wrap break-words"
                          />
                        )}
                      </td>
                    )}
                    {visibleCustomColumns.map((col) => (
                      <td
                        key={col.name}
                        className="px-3 py-2 text-xs text-muted-foreground truncate max-w-[160px]"
                        title={customValues[col.name] ?? ""}
                        data-testid={`cell-custom-${col.name}-${feature.id}`}
                      >
                        {customValues[col.name] ?? "—"}
                      </td>
                    ))}
                    {!isColHidden("assignee") && (
                      <td className="px-2 py-2">
                        {readOnly ? (
                          <span className="text-xs text-muted-foreground">
                            {feature.assignment?.assigneeName || "Unassigned"}
                          </span>
                        ) : (
                          <AssigneeSelect
                            featureId={feature.id}
                            currentAssigneeId={feature.assignment?.assigneeId ?? null}
                            teamMembers={teamMembers ?? []}
                          />
                        )}
                      </td>
                    )}
                    {showRowDelete && (
                      <td className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            setFeatureToDelete({ id: feature.id, name: feature.feature })
                          }
                          className="text-muted-foreground/60 hover:text-destructive"
                          title="Delete row"
                          data-testid={`delete-feature-${feature.id}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </DualScrollTable>

      <div className="flex items-center justify-between py-1">
        <p className="text-xs text-muted-foreground">
          Showing {features.length > 0 ? (page - 1) * PAGE_SIZE + 1 : 0}–
          {Math.min(page * PAGE_SIZE, total)} of {total.toLocaleString()} features
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            data-testid="button-prev-page"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </Button>
          <span className="text-xs text-muted-foreground px-2">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            data-testid="button-next-page"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <AlertDialog
        open={!!featureToDelete}
        onOpenChange={(open) => !open && setFeatureToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this feature?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes “{featureToDelete?.name}” along with its assignment
              and custom values. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-feature">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteFeature}
              disabled={deleteFeature.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="confirm-delete-feature"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={bulkDeleteOpen}
        onOpenChange={(open) => !bulkDeleteFeatures.isPending && setBulkDeleteOpen(open)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size} requirement{selectedIds.size === 1 ? "" : "s"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the selected requirement
              {selectedIds.size === 1 ? "" : "s"} along with their assignments and custom
              values. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={bulkDeleteFeatures.isPending}
              data-testid="cancel-bulk-delete"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleBulkDelete();
              }}
              disabled={bulkDeleteFeatures.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="confirm-bulk-delete"
            >
              {bulkDeleteFeatures.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!columnToDelete}
        onOpenChange={(open) => !open && setColumnToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this custom column?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the “{columnToDelete?.label}” column and its values
              across every feature. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-delete-column">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteColumn}
              disabled={deleteCustomColumn.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="confirm-delete-column"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

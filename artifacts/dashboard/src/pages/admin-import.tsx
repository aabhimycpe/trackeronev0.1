import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useCommitImport,
  useGetImportJob,
  useListImportJobs,
  getListImportJobsQueryKey,
  getGetImportJobQueryKey,
  getPreviewImportUrl,
  getExportFeaturesUrl,
  ApiError,
  type ImportPreview,
  type ImportColumnMappingEntry,
  type ImportJob,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Progress } from "@/components/ui/progress";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useProduct } from "@/lib/product-context";
import {
  UploadCloud,
  Download,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from "lucide-react";

const IGNORE = "__ignore__";
const CUSTOM = "__custom__";
const CUSTOM_PREFIX = "custom:";

const CORE_TARGETS: { value: string; label: string }[] = [
  { value: "category", label: "Category" },
  { value: "module", label: "Module" },
  { value: "feature", label: "Feature" },
  { value: "description", label: "Description" },
  { value: "phase", label: "Phase / Timeline" },
  { value: "priority", label: "Priority" },
  { value: "owner", label: "Owner" },
  { value: "status", label: "Status" },
  { value: "release", label: "Release" },
  { value: "notes", label: "Notes" },
];

// URL- and key-safe identifier for a custom column derived from its label.
function slugColumn(raw: string): string {
  return (raw ?? "")
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  pending_review: { label: "Pending review", className: "bg-amber-100 text-amber-700 border-amber-300" },
  processing: { label: "Processing", className: "bg-blue-100 text-blue-700 border-blue-300" },
  completed: { label: "Completed", className: "bg-emerald-100 text-emerald-700 border-emerald-300" },
  failed: { label: "Failed", className: "bg-red-100 text-red-700 border-red-300" },
};

export default function AdminImportPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [columns, setColumns] = useState<ImportColumnMappingEntry[]>([]);
  const [activeJobId, setActiveJobId] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  const { productId, trackerId, isAllTrackers } = useProduct();
  const commitImport = useCommitImport();
  const listParams = { productId };
  const { data: jobs } = useListImportJobs(listParams, {
    query: { queryKey: getListImportJobsQueryKey(listParams) },
  });

  const targetOptions = [
    { value: IGNORE, label: "Ignore" },
    ...CORE_TARGETS,
    { value: CUSTOM, label: "Custom column" },
  ];

  const resetWizard = () => {
    setPreview(null);
    setColumns([]);
    setActiveJobId(null);
  };

  // Discard any in-progress import wizard state when the active scope changes,
  // so a preview/commit can never be applied to the wrong product or tracker.
  useEffect(() => {
    setPreview(null);
    setColumns([]);
    setActiveJobId(null);
  }, [productId, trackerId]);

  const handleFile = async (file: File) => {
    setUploading(true);
    resetWizard();
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(getPreviewImportUrl({ productId, trackerId }), {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Upload failed (${res.status})`);
      }
      const data: ImportPreview = await res.json();
      setPreview(data);
      setColumns(data.mapping.columns);
      void queryClient.invalidateQueries({ queryKey: getListImportJobsQueryKey() });
    } catch (err) {
      toast({
        title: "Could not read file",
        description: err instanceof Error ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const setColumnTarget = (sourceIndex: number, value: string) => {
    setColumns((prev) => {
      // Compute the new target for the changed column first so other columns can
      // be deduped against it (custom columns dedupe by their custom:<slug> key).
      let newTarget: string | null = null;
      if (value !== IGNORE && value !== CUSTOM) {
        newTarget = value;
      } else if (value === CUSTOM) {
        const seed =
          prev.find((c) => c.sourceIndex === sourceIndex)?.sourceHeader?.trim() ||
          `Column ${sourceIndex + 1}`;
        newTarget = `${CUSTOM_PREFIX}${slugColumn(seed)}`;
      }
      return prev.map((c) => {
        if (c.sourceIndex === sourceIndex) {
          if (value === IGNORE) {
            return { ...c, targetField: null, customLabel: null, needsReview: false };
          }
          if (value === CUSTOM) {
            const label = c.sourceHeader?.trim() || `Column ${c.sourceIndex + 1}`;
            return { ...c, targetField: newTarget, customLabel: label, needsReview: false };
          }
          return { ...c, targetField: newTarget, customLabel: null, needsReview: false };
        }
        // Prevent the same target (including a custom slug) being assigned twice.
        if (newTarget && c.targetField === newTarget) {
          return { ...c, targetField: null, customLabel: null, needsReview: true };
        }
        return c;
      });
    });
  };

  const setColumnLabel = (sourceIndex: number, label: string) => {
    setColumns((prev) => {
      const newTarget = `${CUSTOM_PREFIX}${slugColumn(label)}`;
      return prev.map((c) => {
        if (c.sourceIndex === sourceIndex) {
          // An empty slug (e.g. a label of only symbols) is not a valid key, so
          // flag the row for review until the admin enters a usable name.
          return {
            ...c,
            customLabel: label,
            targetField: newTarget,
            needsReview: slugColumn(label).length === 0,
          };
        }
        // Renaming a custom column may collide with another column's slug.
        if (slugColumn(label) && c.targetField === newTarget) {
          return { ...c, targetField: null, customLabel: null, needsReview: true };
        }
        return c;
      });
    });
  };

  const selectValueFor = (target: string | null | undefined): string => {
    if (!target) return IGNORE;
    if (target.startsWith(CUSTOM_PREFIX)) return CUSTOM;
    return target;
  };

  const mappedCount = columns.filter((c) => c.targetField).length;
  const reviewCount = columns.filter((c) => c.needsReview).length;
  const hasFeature = columns.some((c) => c.targetField === "feature");
  const hasModule = columns.some((c) => c.targetField === "module");
  // A custom column key must be a non-empty canonical slug; mirror the server
  // rule so the wizard blocks anything the commit endpoint would reject.
  const hasInvalidCustom = columns.some((c) => {
    if (c.targetField?.startsWith(CUSTOM_PREFIX) !== true) return false;
    const key = c.targetField.slice(CUSTOM_PREFIX.length);
    return key.length === 0 || key !== slugColumn(key);
  });

  const handleCommit = () => {
    if (!preview) return;
    commitImport.mutate(
      { jobId: preview.jobId, data: { mapping: { columns } }, params: { productId } },
      {
        onSuccess: (job) => {
          setActiveJobId(job.id);
          void queryClient.invalidateQueries({ queryKey: getListImportJobsQueryKey() });
          toast({ title: "Import started", description: "Processing rows…" });
        },
        onError: (err) => {
          const e: unknown = err;
          const msg =
            e instanceof ApiError ? `${e.status}` : e instanceof Error ? e.message : "";
          toast({ title: "Could not start import", description: msg, variant: "destructive" });
        },
      }
    );
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await fetch(
        getExportFeaturesUrl(isAllTrackers ? { productId } : { trackerId }),
        { credentials: "include" },
      );
      if (!res.ok) throw new Error(`Export failed (${res.status})`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "trackerone-features.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast({
        title: "Export failed",
        description: err instanceof Error ? err.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Import &amp; Export</h1>
          <p className="text-muted-foreground">
            Upload an Excel feature matrix to bulk-update the tracker, or export the current data.
          </p>
        </div>
        <Button variant="outline" onClick={handleExport} disabled={exporting}>
          {exporting ? <Spinner className="h-4 w-4 mr-2" /> : <Download className="h-4 w-4 mr-2" />}
          Export .xlsx
        </Button>
      </div>

      {isAllTrackers ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Importing is disabled in the "All trackers" overview. Select a specific
            tracker to upload a spreadsheet. You can still export the combined data above.
          </CardContent>
        </Card>
      ) : (
      <>
      {/* Step 1: upload */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Upload spreadsheet</CardTitle>
          <CardDescription>Accepts .xlsx files up to 10&nbsp;MB.</CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed py-10 text-center transition-colors hover:border-primary/50"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
          >
            <UploadCloud className="h-8 w-8 text-muted-foreground" />
            <div className="text-sm text-muted-foreground">
              Drag &amp; drop your file here, or
            </div>
            <Button
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <Spinner className="h-4 w-4 mr-2" /> : <FileSpreadsheet className="h-4 w-4 mr-2" />}
              Choose file
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Step 2: mapping review */}
      {preview && !activeJobId && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-4">
              <div>
                <CardTitle className="text-base">2. Review column mapping</CardTitle>
                <CardDescription>
                  {preview.filename} · {preview.totalRows} rows · {mappedCount} columns mapped
                  {reviewCount > 0 && (
                    <span className="text-amber-600">
                      {" "}· {reviewCount} need review
                    </span>
                  )}
                </CardDescription>
              </div>
              <Button
                onClick={handleCommit}
                disabled={
                  commitImport.isPending || !hasFeature || !hasModule || hasInvalidCustom
                }
              >
                {commitImport.isPending ? <Spinner className="h-4 w-4 mr-2" /> : null}
                Run import
              </Button>
            </div>
            {(!hasFeature || !hasModule) && (
              <p className="text-sm text-amber-600 flex items-center gap-1 pt-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                Map both a <strong>Module</strong> and a <strong>Feature</strong> column to continue.
              </p>
            )}
            {hasInvalidCustom && (
              <p className="text-sm text-amber-600 flex items-center gap-1 pt-1">
                <AlertTriangle className="h-3.5 w-3.5" />
                Give every custom column a name before importing.
              </p>
            )}
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Spreadsheet column</TableHead>
                    <TableHead>Maps to</TableHead>
                    <TableHead className="w-32">Confidence</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {columns.map((col) => (
                    <TableRow
                      key={col.sourceIndex}
                      className={col.needsReview ? "bg-amber-50/50" : undefined}
                    >
                      <TableCell className="font-medium">
                        {col.sourceHeader || <span className="text-muted-foreground">(blank)</span>}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Select
                            value={selectValueFor(col.targetField)}
                            onValueChange={(v) => setColumnTarget(col.sourceIndex, v)}
                          >
                            <SelectTrigger className="h-8 w-56">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {targetOptions.map((opt) => (
                                <SelectItem key={opt.value} value={opt.value}>
                                  {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {col.targetField?.startsWith(CUSTOM_PREFIX) && (
                            <Input
                              value={col.customLabel ?? ""}
                              onChange={(e) => setColumnLabel(col.sourceIndex, e.target.value)}
                              placeholder="Column name"
                              className="h-8 w-44"
                              data-testid={`custom-label-${col.sourceIndex}`}
                            />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {col.targetField ? (
                          col.needsReview ? (
                            <Badge variant="outline" className="text-amber-600 border-amber-300">
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              {Math.round(col.confidence * 100)}%
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="text-emerald-600 border-emerald-300">
                              {Math.round(col.confidence * 100)}%
                            </Badge>
                          )
                        ) : (
                          <span className="text-xs text-muted-foreground">Ignored</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Sample preview */}
            <div>
              <p className="text-sm font-medium mb-2">Data preview (first {preview.sampleRows.length} rows)</p>
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {preview.headers.map((h, i) => (
                        <TableHead key={i} className="whitespace-nowrap">{h}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {preview.sampleRows.map((row, ri) => (
                      <TableRow key={ri}>
                        {preview.headers.map((_, ci) => (
                          <TableCell key={ci} className="max-w-[220px] truncate text-muted-foreground">
                            {row[ci] ?? ""}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: progress */}
      {activeJobId && (
        <ImportProgress
          jobId={activeJobId}
          onDone={() => {
            void queryClient.invalidateQueries({ queryKey: getListImportJobsQueryKey() });
            void queryClient.invalidateQueries({
              queryKey: getGetImportJobQueryKey(activeJobId),
            });
          }}
          onReset={resetWizard}
        />
      )}
      </>
      )}

      {/* History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Import history</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>File</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Inserted</TableHead>
                  <TableHead className="text-right">Updated</TableHead>
                  <TableHead className="text-right">Skipped</TableHead>
                  <TableHead className="text-right">Errors</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(!jobs || jobs.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No imports yet.
                    </TableCell>
                  </TableRow>
                )}
                {jobs?.map((job: ImportJob) => {
                  const badge = STATUS_BADGE[job.status] ?? STATUS_BADGE.pending_review;
                  return (
                    <TableRow key={job.id}>
                      <TableCell className="font-medium max-w-[240px] truncate">
                        {job.filename}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={badge.className}>
                          {badge.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">{job.inserted}</TableCell>
                      <TableCell className="text-right">{job.updated}</TableCell>
                      <TableCell className="text-right">{job.skipped}</TableCell>
                      <TableCell className="text-right">{job.errorsCount}</TableCell>
                      <TableCell className="text-muted-foreground whitespace-nowrap">
                        {new Date(job.createdAt).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ImportProgress({
  jobId,
  onDone,
  onReset,
}: {
  jobId: number;
  onDone: () => void;
  onReset: () => void;
}) {
  const doneFiredRef = useRef(false);
  const { productId } = useProduct();
  const { data: job } = useGetImportJob(jobId, { productId }, {
    query: {
      queryKey: getGetImportJobQueryKey(jobId, { productId }),
      refetchInterval: (query) => {
        const status = query.state.data?.status;
        return status === "completed" || status === "failed" ? false : 1000;
      },
    },
  });

  if (!job) {
    return (
      <Card>
        <CardContent className="py-8 flex justify-center">
          <Spinner className="h-5 w-5" />
        </CardContent>
      </Card>
    );
  }

  const processed = job.inserted + job.updated + job.skipped + job.errorsCount;
  const pct = job.totalRows > 0 ? Math.round((processed / job.totalRows) * 100) : 0;
  const finished = job.status === "completed" || job.status === "failed";
  if (finished && !doneFiredRef.current) {
    doneFiredRef.current = true;
    onDone();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          {job.status === "completed" && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
          {job.status === "failed" && <XCircle className="h-5 w-5 text-red-600" />}
          {job.status === "processing" && <Spinner className="h-4 w-4" />}
          {job.status === "completed"
            ? "Import complete"
            : job.status === "failed"
              ? "Import failed"
              : "Importing…"}
        </CardTitle>
        <CardDescription>{job.filename}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1">
          <Progress value={pct} />
          <p className="text-xs text-muted-foreground">
            {processed} / {job.totalRows} rows processed ({pct}%)
          </p>
        </div>

        {job.status === "failed" && job.errorMessage && (
          <p className="text-sm text-red-600">{job.errorMessage}</p>
        )}

        <div className="grid grid-cols-4 gap-3">
          <SummaryStat label="Inserted" value={job.inserted} className="text-emerald-600" />
          <SummaryStat label="Updated" value={job.updated} className="text-blue-600" />
          <SummaryStat label="Skipped" value={job.skipped} className="text-muted-foreground" />
          <SummaryStat label="Errors" value={job.errorsCount} className="text-red-600" />
        </div>

        {finished && (
          <Button variant="outline" onClick={onReset}>
            Import another file
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function SummaryStat({
  label,
  value,
  className,
}: {
  label: string;
  value: number;
  className?: string;
}) {
  return (
    <div className="rounded-lg border p-3 text-center">
      <div className={`text-2xl font-bold ${className ?? ""}`}>{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

export type TargetField =
  | "category"
  | "module"
  | "feature"
  | "description"
  | "phase"
  | "priority"
  | "owner"
  | "status"
  | "release"
  | "notes"
  | string; // custom:<slug>

export interface ColumnMappingEntry {
  sourceIndex: number;
  sourceHeader: string;
  targetField: string | null;
  customLabel?: string | null;
  confidence: number;
  needsReview: boolean;
}

export interface ColumnMapping {
  columns: ColumnMappingEntry[];
}

export const CONFIDENCE_THRESHOLD = 0.7;
export const CUSTOM_PREFIX = "custom:";

// The flat core fields imported from the spreadsheet, in display order.
export const CORE_TARGETS: string[] = [
  "category",
  "module",
  "feature",
  "description",
  "phase",
  "priority",
  "owner",
  "status",
  "release",
  "notes",
];

// URL- and key-safe identifier for a custom column derived from its header.
export function slugColumn(raw: string): string {
  return (raw ?? "")
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function normalize(raw: string): string {
  return (raw ?? "")
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Array(n + 1);
  const curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function similarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  // substring / containment
  if (a.includes(b) || b.includes(a)) return 0.85;
  // token overlap
  const ta = new Set(a.split(" "));
  const tb = new Set(b.split(" "));
  const inter = [...ta].filter((t) => tb.has(t)).length;
  const union = new Set([...ta, ...tb]).size;
  const tokenScore = union > 0 ? inter / union : 0;
  // edit distance ratio
  const dist = levenshtein(a, b);
  const editScore = 1 - dist / Math.max(a.length, b.length);
  return Math.max(tokenScore, editScore);
}

interface Candidate {
  target: string;
  synonyms: string[];
}

export function buildCandidates(): Candidate[] {
  return [
    { target: "category", synonyms: ["category", "categories", "group", "grouping"] },
    { target: "module", synonyms: ["module", "modules", "component", "area"] },
    {
      target: "feature",
      synonyms: ["feature", "feature name", "requirement", "name", "item", "task"],
    },
    {
      target: "description",
      synonyms: ["description", "desc", "details", "summary", "detail"],
    },
    { target: "phase", synonyms: ["phase", "timeline", "milestone", "stage"] },
    { target: "priority", synonyms: ["priority", "prio", "importance"] },
    { target: "owner", synonyms: ["owner", "responsible", "assigned to", "dri", "lead"] },
    { target: "status", synonyms: ["status", "state", "progress"] },
    {
      target: "release",
      synonyms: ["release", "version", "target release", "release version"],
    },
    { target: "notes", synonyms: ["notes", "note", "comment", "comments", "remarks"] },
  ];
}

export function mapColumns(headers: string[]): ColumnMapping {
  const candidates = buildCandidates();

  // Track exact-duplicate headers. The first occurrence is eligible for a core
  // mapping; any later column with the same normalized header is skipped so
  // duplicate columns (e.g. a repeated "Priority") don't fight for a target or
  // get silently re-mapped to a custom column.
  const seenHeader = new Set<string>();
  const isDuplicate = headers.map((header) => {
    const norm = normalize(header);
    if (!norm) return false;
    if (seenHeader.has(norm)) return true;
    seenHeader.add(norm);
    return false;
  });

  // Score every (column, candidate) pair.
  interface Scored {
    sourceIndex: number;
    target: string;
    score: number;
  }
  const scored: Scored[] = [];
  headers.forEach((header, sourceIndex) => {
    if (isDuplicate[sourceIndex]) return;
    const normHeader = normalize(header);
    for (const cand of candidates) {
      let best = 0;
      for (const syn of cand.synonyms) {
        best = Math.max(best, similarity(normHeader, normalize(syn)));
      }
      if (best > 0) scored.push({ sourceIndex, target: cand.target, score: best });
    }
  });

  // Greedy assignment: highest score first, each column and each target used once.
  scored.sort((a, b) => b.score - a.score);
  const columnAssigned = new Map<number, { target: string; score: number }>();
  const targetTaken = new Set<string>();
  for (const s of scored) {
    if (columnAssigned.has(s.sourceIndex) || targetTaken.has(s.target)) continue;
    columnAssigned.set(s.sourceIndex, { target: s.target, score: s.score });
    targetTaken.add(s.target);
  }

  const columns: ColumnMappingEntry[] = headers.map((header, sourceIndex) => {
    // Duplicate columns and blank headers are skipped entirely.
    if (isDuplicate[sourceIndex] || !normalize(header)) {
      return {
        sourceIndex,
        sourceHeader: header,
        targetField: null,
        customLabel: null,
        confidence: 0,
        needsReview: false,
      };
    }

    const assigned = columnAssigned.get(sourceIndex);
    if (!assigned || assigned.score < 0.4) {
      // No confident core match: suggest preserving the column as a custom
      // per-feature attribute (the default for unrecognized columns).
      const slug = slugColumn(header);
      return {
        sourceIndex,
        sourceHeader: header,
        targetField: slug ? `${CUSTOM_PREFIX}${slug}` : null,
        customLabel: slug ? header.toString().trim() : null,
        confidence: assigned ? Math.round(assigned.score * 100) / 100 : 0,
        needsReview: true,
      };
    }
    const confidence = Math.round(assigned.score * 100) / 100;
    return {
      sourceIndex,
      sourceHeader: header,
      targetField: assigned.target,
      confidence,
      needsReview: confidence < CONFIDENCE_THRESHOLD,
    };
  });

  return { columns };
}

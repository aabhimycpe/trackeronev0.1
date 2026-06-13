export * from "./generated/api";
export * from "./generated/types";

// The zod generator emits path-param schemas named `XxxParams` (values), while
// the typescript schema generator emits query-param types with the same names
// for operations that have both a path id and a scope query param. Explicitly
// re-export the runtime zod schemas so the value wins over the (unused) type and
// the `export *` ambiguity is resolved.
export {
  AssignFeatureParams,
  CommitImportParams,
  DeleteFeatureParams,
  DeleteTeamMemberParams,
  GetFeatureParams,
  GetImportJobParams,
  UnassignFeatureParams,
  UpdateFeatureParams,
  UpdateFeatureStatusParams,
  UpdateTeamMemberParams,
} from "./generated/api";

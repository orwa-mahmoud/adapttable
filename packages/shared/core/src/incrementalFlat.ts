/**
 * Filtered and sorted row snapshots, without grouping — `@adapttable/core/incremental-flat`.
 *
 * `createIncrementalView` stays the snapshot that can group and total.
 * Import this entry when a patch log never groups: the grouping code is not
 * in this graph.
 *
 * ```ts
 * import { createFlatIncrementalView } from "@adapttable/core/incremental-flat";
 * ```
 *
 * @packageDocumentation
 */
export type { ExtraFilters, FilterValue } from "./contracts/columns";
export type {
  FlatIncrementalConfig,
  FlatIncrementalView,
  FlatRowPatch,
  FlatRowPatchLog,
  FlatRowPatchOptions,
} from "./rows/flatIncremental";
export {
  applyFlatRowPatches,
  applyFlatRowPatchLog,
  configureFlatIncrementalView,
  createFlatIncrementalView,
} from "./rows/flatIncremental";

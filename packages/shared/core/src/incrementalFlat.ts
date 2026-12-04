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
 */
export {
  applyFlatRowPatches,
  applyFlatRowPatchLog,
  createFlatIncrementalView,
} from "./rows/flatIncremental";

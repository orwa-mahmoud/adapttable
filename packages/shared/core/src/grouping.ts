/**
 * Row grouping — `@adapttable/core/grouping`.
 *
 * The pure grouping projection and the panel model the bindings already
 * share. Every name here is also exported from `@adapttable/core`, from the
 * same source module. The incremental cache stays on the root.
 *
 * @packageDocumentation
 */
export {
  parseGroupAggregateOverrides,
  queryAggregateOps,
  serializeGroupAggregateOverrides,
  withGroupAggregateOverrides,
  withQueryAggregateOverrides,
} from "./grouping/groupAggregateOverrides";
export {
  formatGroupBy,
  type GroupByInput,
  parseGroupBy,
} from "./grouping/groupKeys";
export {
  groupAggregateEntries,
  groupAggregateNode,
  groupLeafCount,
  type GroupRowCell,
  type GroupRowLayout,
  groupRowLayout,
} from "./grouping/groupRowLayout";
export {
  buildGroupedFlatModel,
  type BuildGroupedFlatModelOptions,
  formatGroupLabel,
  type GroupedFlatEntry,
  groupValueKey,
  type RowGroupLevel,
  type RowGroupRef,
} from "./grouping/groupRows";
export { groupSelectionState } from "./grouping/groupSelection";

/**
 * Member types the signatures above hand back. Already public on
 * `@adapttable/core`.
 */
export type { AggregationSourceSupport } from "./aggregate/aggregatable";
export type { ExtraEntry, ExtraRow, ExtraRowKind } from "./rows/extraRows";
export type { HeaderSelectionState } from "./selection/selectionState";

// Aggregation values: summaries, group totals and their declared operations.
export type { ResolvedAggregatable } from "./aggregate/aggregatable";
export {
  resolveAggregatable,
  resolveAggregatableColumns,
} from "./aggregate/aggregatable";
export type { GroupAggregatesMapper } from "./aggregate/aggregate";
export { aggregate, declaredAggregates } from "./aggregate/aggregate";
export type {
  AggregationModelInput,
  EffectiveAggregation,
  EffectiveAggregationInput,
  EffectiveAggregationKind,
} from "./aggregate/aggregationModel";
export {
  AGGREGATE_SUPPRESSED,
  aggregationModel,
  resolveEffectiveAggregation,
  restoreAggregationDefaults,
  serializeAggregationDerivedKey,
} from "./aggregate/aggregationModel";
export { computedAggregateKeys } from "./aggregate/computedAggregateKeys";

// Types this entry's own signatures hand back.
export type { FILTER_TYPES } from "./index";
export type * from "./signatureTypes";

// The grouped incremental view: patches re-evaluate rows, groups and totals.
export {
  createIncrementalView,
  type IncrementalView,
} from "./rows/incremental";

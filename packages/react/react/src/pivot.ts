"use no memo";

/**
 * Pivot tables — `@adapttable/core/pivot`.
 *
 * A separate entry point, so a table that never pivots never downloads the
 * engine. Import it and you get the calculation; the rendering stays with
 * whichever adapter you are using.
 *
 * ```tsx
 * import { pivot } from "@adapttable/core/pivot";
 *
 * const result = pivot(rows, {
 *   rows: ["region", "team"],
 *   columns: ["quarter"],
 *   measures: [{ key: "amount", agg: "sum" }],
 * });
 * ```
 *
 * `pivotTableModel` turns that result into the props a `DataTable` takes, so
 * the rendering is your kit's rather than your own markup:
 *
 * ```tsx
 * <DataTable {...pivotTableModel(result)} />;
 * ```
 */
export type { ColumnDef } from "./columnDef";
export {
  PIVOT_ROW_COLUMN_KEY,
  type PivotTableModel,
  pivotTableModel,
  type PivotTableModelOptions,
} from "./pivot/pivotTableModel";
export {
  usePivotUrlState,
  type UsePivotUrlStateOptions,
  type UsePivotUrlStateResult,
} from "./pivot/pivotUrlState";
export type { UrlStateAdapter } from "./url/adapter";
export type { AggregateName, Aggregator } from "@adapttable/core";
export type { TableLabels } from "@adapttable/core";
export { type PivotField, type PivotZone } from "@adapttable/core";
export {
  type PivotColumnLeaf,
  type PivotColumnNode,
  type PivotConfig,
  type PivotMeasure,
  type PivotOptions,
  type PivotResult,
  type PivotRow,
  type PivotRowKind,
} from "@adapttable/core";
export { type PivotUrlState } from "@adapttable/core";
export {
  type QueryPivotPage,
  type QueryPivotRow,
  type ServerPivotOptions,
} from "@adapttable/core";
export {
  deserializePivot,
  deserializePivotState,
  serializePivot,
  serializePivotState,
} from "@adapttable/core/binding";
export {
  assignField,
  availableFields,
  EMPTY_PIVOT_CONFIG,
  isPivotReady,
  measureLabel,
  moveField,
  removeField,
  setMeasureAgg,
} from "@adapttable/core/pivot";
export { pivot, PIVOT_BLANK } from "@adapttable/core/pivot";
export { serverPivotResult } from "@adapttable/core/pivot";
// Everything `@adapttable/core/pivot` exports, so a kit's pivot entry passes
// this binding on and never imports core itself.
export * from "@adapttable/core/pivot";

/**
 * The member types the signatures above hand back.
 *
 * A subpath that exports `ColumnDef` but not `ColumnHeaderContext` hands
 * a consumer a type whose parts they cannot name. These are already
 * public on `@adapttable/core`; this is the same declaration, reachable
 * from the entry that returns it.
 */
export type { CellEditor } from "@adapttable/core";
export type { ColumnFilter } from "@adapttable/core";
export type {
  CellProps,
  ColumnFooterContext,
  ColumnGroupShow,
  ColumnHeaderContext,
  SortableValue,
} from "@adapttable/core";

/**
 * The member types the signatures above hand back.
 *
 * A subpath that exports `ColumnDef` but not `ColumnHeaderContext` hands
 * a consumer a type whose parts they cannot name. These are already
 * public on `@adapttable/core`; this is the same declaration, reachable
 * from the entry that returns it.
 */
export type {
  CellEditorOption,
  CustomCellEditorRender,
} from "@adapttable/core";
export type { FilterDef, FilterType } from "@adapttable/core";
export type { ColumnHeaderController } from "@adapttable/core";

/**
 * The member types the signatures above hand back.
 *
 * A subpath that exports `ColumnDef` but not `ColumnHeaderContext` hands
 * a consumer a type whose parts they cannot name. These are already
 * public on `@adapttable/core`; this is the same declaration, reachable
 * from the entry that returns it.
 */
export type { CustomCellEditorCtrl } from "@adapttable/core";
export type { FilterOptionsSource } from "@adapttable/core";

/**
 * The member types the signatures above hand back.
 *
 * A subpath that exports `ColumnDef` but not `ColumnHeaderContext` hands
 * a consumer a type whose parts they cannot name. These are already
 * public on `@adapttable/core`; this is the same declaration, reachable
 * from the entry that returns it.
 */
export type { FilterOption } from "@adapttable/core";
export { PIVOT_GRAND_TOTAL_KEY, PIVOT_ZONES } from "@adapttable/core/binding";

/* ── The core names every binding's /pivot entry serves ── */
export type {
  PivotLeafColumnLayout,
  PivotTableLayout,
  PivotZoneEntry,
  PivotZoneModel,
} from "@adapttable/core/pivot";
export {
  PIVOT_AGGREGATIONS,
  PIVOT_ROW_INDENT,
  pivotLeafColumnKey,
  pivotLeafGroup,
  pivotMeasureAggName,
  pivotPanelZones,
  pivotRowCaption,
  pivotRowIndentStyle,
  pivotTableLayout,
  pivotZoneLabel,
} from "@adapttable/core/pivot";

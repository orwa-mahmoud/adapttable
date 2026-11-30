/** Opt-in Angular feature factories and their options. @packageDocumentation */
export {
  cellNavigation,
  type CellNavigationOptions,
} from "./features/cellNavigation";
export { editHistory } from "./features/editHistory";
export {
  batchEditing,
  dirtyIndicators,
  editing,
  type EditingLifecycleExtras,
  rowEditing,
} from "./features/editing";
export {
  bulkActions,
  cellSpan,
  collapsibleColumnGroups,
  columnMenu,
  columnSelectionCheckbox,
  commandPalette,
  type CommandPaletteOptions,
  contextMenu,
  type ContextMenuOptions,
  extraRows,
  feature,
  fitColumns,
  headerFilters,
  multiSort,
  pinnedSummaryRows,
  print,
  resizableColumns,
  rowAppearance,
  type RowAppearanceOptions,
  savedViews,
  selection,
  type SelectionOptions,
  sidePanel,
  type SidePanelOptions,
  type SidePanelPanel,
  statusBar,
  undoRedoButtons,
} from "./features/factories";
export { filterTypes } from "./features/filters";
export { findInTable } from "./features/findInTable";
export { grouping, type GroupingExtras } from "./features/grouping";
export {
  groupingPanel,
  type GroupingPanelExtras,
} from "./features/groupingPanel";
export { nestedTable, rowDetail } from "./features/rowDetail";
export {
  rowPinning,
  type RowPinningFeatureOptions,
} from "./features/rowPinning";
export { rowReorder } from "./features/rowReorder";
export { selectionStats } from "./features/selectionStats";
export { tree, type TreeFeatureOptions } from "./features/tree";
export { virtualize, type VirtualizeOptions } from "./features/virtualize";
export {
  type FilterControl,
  type FilterRangeControl,
  injectFilter,
  injectSearch,
  type InjectSearchOptions,
  injectSort,
  injectTableLink,
  type SearchControl,
  type SortControl,
  type TableLink,
} from "./link/injectTableLink";
export { type SelectionStatsOptions } from "@adapttable/core";

// Types this entry's own signatures hand back, named from their owning entry.
export type {
  AdaptTableFeature,
  BatchEditHandler,
  CellEditHandler,
  DirtyEdits,
  EditHistoryHandle,
  EditHistoryOptions,
  FeatureMountContext,
  FeatureState,
  MaybeSignal,
  NestedTable,
  NestedTableContext,
  NestedTableFor,
  Renderer,
  RowDetailContext,
  RowEditHandler,
  SlotComponent,
} from "@adapttable/angular";

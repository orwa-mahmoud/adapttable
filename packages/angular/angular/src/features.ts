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
  type EditingOptions,
  rowEditing,
} from "./features/editing";
export {
  bulkActions,
  cellSpan,
  collapsibleColumnGroups,
  columnGroups,
  columnLayout,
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
  type SelectionFeatureOptions,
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
export {
  nestedTable,
  rowDetail,
  type RowDetailFeatureOptions,
} from "./features/rowDetail";
export {
  rowPinning,
  type RowPinningFeatureOptions,
} from "./features/rowPinning";
export { rowReorder } from "./features/rowReorder";
export { selectionStats } from "./features/selectionStats";
export { tree, type TreeFeatureOptions } from "./features/tree";
export { urlState, type UrlStateFeatureOptions } from "./features/urlState";
export {
  AdaptViewCell,
  AdaptViewItem,
  AdaptViewItems,
  AdaptViewLine,
} from "./features/viewDirectives";
export { views } from "./features/views";
export type {
  CustomLayoutCell,
  CustomLayoutContainerProps,
  CustomLayoutItemProps,
  CustomLayoutRender,
  CustomLayoutView,
  CustomLayoutVirtual,
} from "./features/viewsContract";
export {
  type FilterControl,
  type FilterRangeControl,
  injectFilter,
  injectPagination,
  injectSearch,
  type InjectSearchOptions,
  injectSort,
  injectTableLink,
  injectViews,
  type PaginationControl,
  type SearchControl,
  type SortControl,
  type TableLink,
  type ViewsControl,
} from "./link/injectTableLink";
export {
  virtualize,
  type VirtualizeOptions,
} from "@adapttable/angular/virtualize";
export type {
  CustomLayoutLine,
  ViewModeDef,
  ViewsOptions,
} from "@adapttable/core/binding";

// Types this entry's own signatures hand back, named from their owning entry.
export type { MaybeSignalOptional } from "./store";
export type {
  AdaptTableFeature,
  BatchEditHandler,
  CellContext,
  CellEditHandler,
  ColumnDef,
  DirtyEdits,
  EditHistoryHandle,
  EditHistoryOptions,
  FeatureMountContext,
  FeatureState,
  FooterContext,
  HeaderContext,
  MaybeSignal,
  NestedTable,
  NestedTableContext,
  NestedTableFor,
  Renderer,
  RowDetailContext,
  RowEditHandler,
  SlotComponent,
} from "@adapttable/angular";

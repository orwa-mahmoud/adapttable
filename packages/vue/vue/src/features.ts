/** Opt-in feature factories and their configuration options. */
export type {
  CommandPaletteOptions,
  SidePanelOptions,
  SidePanelPanel,
} from "./actions/contracts";
export { bulkActions } from "./bulk-actions";
export { commandPalette } from "./command-palette";
export type { ContextMenuOptions } from "./context-menu";
export { contextMenu } from "./context-menu";
export type { EditingOptions } from "./editing";
export {
  batchEditing,
  dirtyIndicators,
  editHistory,
  editing,
  rowEditing,
  undoRedoButtons,
} from "./editing";
export { exportCsv } from "./export-csv";
export { cards } from "./features/cards";
export { columnMenu } from "./features/columnMenu";
export { densityChooser } from "./features/density";
export { fullscreen } from "./features/fullscreen";
export type { GroupingExtras, StaticGroupingExtras } from "./features/grouping";
export { grouping } from "./features/grouping";
export type {
  RowAppearanceOptions,
  SelectionFeatureOptions,
} from "./features/headlessFactories";
export {
  cellSpan,
  collapsibleColumnGroups,
  columnGroups,
  columnLayout,
  extraRows,
  fitColumns,
  multiSort,
  pinnedSummaryRows,
  resizableColumns,
  rowAppearance,
  selection,
} from "./features/headlessFactories";
export { feature } from "./features/hostFeature";
export { rowActions } from "./features/rowActions";
export {
  nestedTable,
  rowDetail,
  type RowDetailFeatureOptions,
} from "./features/rowDetail";
export type { RowPinningFeatureOptions } from "./features/rowPinning";
export { rowPinning } from "./features/rowPinning";
export { savedViews } from "./features/savedViews";
export type { TreeFeatureOptions } from "./features/tree";
export { tree } from "./features/tree";
export type { UrlStateFeatureOptions } from "./features/urlState";
export { urlState } from "./features/urlState";
export type { FiltersOptions } from "./filters";
export { filters, filterTypes } from "./filters";
export type { HeaderFiltersOptions } from "./header-filters";
export { headerFilters } from "./header-filters";
export {
  type FilterControl,
  type FilterRangeControl,
  type PaginationControl,
  type SearchControl,
  type SortControl,
  type TableLink,
  useFilter,
  usePagination,
  useSearch,
  type UseSearchOptions,
  useSort,
  useTableLink,
  useViews,
  type ViewsControl,
} from "./link/useTableLink";
export type { CellNavigationOptions } from "./navigation/contracts";
export {
  cellNavigation,
  columnSelectionCheckbox,
  findInTable,
  selectionStats,
  statusBar,
} from "./navigation/features";
export { print } from "./print";
export { sidePanel } from "./side-panel";
export { groupingPanel } from "./specialized/groupingPanel";
export { rowReorder } from "./specialized/rowReorder";
export type { VirtualizeOptions } from "./specialized/virtualizeExport";
export { virtualize } from "./specialized/virtualizeExport";
export type {
  CustomLayoutContainerProps,
  CustomLayoutItemProps,
  CustomLayoutRender,
  CustomLayoutView,
  CustomLayoutVirtual,
} from "./views/contracts";
export { views } from "./views/views";
export type { ExportCsvOptions } from "@adapttable/core";
export type {
  CustomLayoutLine,
  ViewModeDef,
  ViewsOptions,
} from "@adapttable/core/binding";
export type { ColumnMenuOptions } from "@adapttable/core/binding";
// Types this entry's own signatures hand back.
export type { SummaryRowFn } from "./aggregate/aggregate";
export type { Attrs } from "./attrs";
export type {
  CellContext,
  ColumnDef,
  ColumnGroup,
  ColumnInput,
  ComponentRenderer,
  FooterContext,
  HeaderContext,
  Renderer,
  RenderFunction,
} from "./columnDef";
export type { ColumnLayout, ColumnLayoutOptions } from "./columns/columnLayout";
export type {
  DirtyEdits,
  EditHistoryHandle,
  EditHistoryOptions,
  TableEditingOptions,
} from "./editing/editingModels";
export type {
  ComposedFeature,
  FeatureMountContext,
  NoCall,
  RowTypedFactory,
  RowTypedFeature,
  RowTypedFeatureList,
  StaticFeatureHost,
  StaticTableFeature,
  TableFeature,
  TableFeatureHost,
} from "./features/tableFeature";
export type { FeatureState } from "./featureState";
export type { GroupCollapseOptions } from "./grouping/groupCollapse";
export type {
  GroupRowModel,
  RowDetailModel,
  TableGrouping,
  TableRowDetail,
  TableTree,
  TreeCellModel,
} from "./hierarchy/models";
export type { TableRowInventory } from "./hierarchy/rowInventory";
export type {
  RowActionControl,
  RowActionControlsInput,
  RowActionControlsProjector,
  TableBodyProjection,
  TableBodyProjectionInput,
  TableBodyProjector,
} from "./layout/modelChannels";
export type {
  DesktopTableModel,
  MobileCardsModel,
  TableBodySlot,
  TableCellModel,
  TableHeaderModel,
  TableRowModel,
} from "./layout/tableModels";
export type {
  TableSummaryCellModel,
  TableSummaryModel,
} from "./layout/tableSummaryModel";
export type { ExtraRow } from "./rows/extraRows";
export type { RowExpansionOptions } from "./rows/rowExpansion";
export type { RowMutationHandlers } from "./rows/rowMutations";
export type { SelectionCheckboxAttrs } from "./selection/checkboxControl";
export type { RowSelection } from "./selection/selection";
export type { SourceViewportOptions } from "./source/sourceLifecycle";
export type { UseFrontendDataOptions } from "./source/useFrontendData";
export type { MaybeRefOrGetterOptional } from "./store";
export type { NestedTable, NestedTableFor } from "./tree/nestedTable";
export type { TreeExpansionOptions } from "./tree/treeExpansion";
export type { UseSavedViewsOptions } from "./url/useSavedViews";
export type { UseTableUrlStateOptions } from "./url/useTableUrlState";
export type {
  TableRail,
  useDataTableBase as useDataTable,
  UseDataTableOptions,
  UseDataTableResult,
} from "./useDataTable";
export type {
  ResolvedTableOptions,
  UseDataTableShellOptions,
} from "./useDataTableShell";

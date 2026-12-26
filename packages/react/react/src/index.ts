/**
 * `@adapttable/react` — headless React binding and structural Chrome.
 *
 * @packageDocumentation
 */
export {
  type BulkActionOutcome,
  type BulkActionRunner,
  useBulkActionRunner,
  type UseBulkActionRunnerOptions,
} from "./actions/useBulkActionRunner";
export type { CommandPaletteOptions } from "./actions/useCommandPalette";
export { type Shortcut } from "./actions/useShortcuts";
export type { ContextMenuOptions } from "./actions/useTableContextMenu";
export { aggregate } from "./aggregate/aggregate";
export { type TableChrome } from "./chrome/tableChromeContract";
export type {
  CellProps,
  ColumnDef,
  ColumnFooterContext,
  ColumnHeaderContext,
  ColumnHeaderController,
  ColumnInput,
  ReactColumnGroupDef,
} from "./columnDef";
export {
  computedColumn,
  type ReactComputedColumnSpec,
} from "./columns/computed";
export { resolveColumns } from "./columns/resolveColumns";
export type {
  FeatureProviderContribution,
  FeatureProviderProps,
  FeatureRender,
  FeatureSlotKey,
} from "./features/providers";
export type {
  FeatureApplyInput,
  FeatureMountContext,
  FeaturePatch,
  NoCall,
  RowTypedFactory,
  RowTypedFeature,
  StaticFeatureHost,
  StaticFeatureMountContext,
  StaticTableFeature,
  TableFeature,
  TableFeatureHost,
} from "./features/tableFeature";
export {
  type ChecklistFilterState,
  type ChecklistValue,
  collectChecklistValues,
  useChecklistFilter,
} from "./filters/checklist";
export {
  type BooleanChoice,
  type BooleanFieldWidget,
  type DateOp,
  type FilterFormSource,
  listFilterValues,
  type NumberOp,
  type RangeFieldWidget,
  type RangeOpArity,
  type RangeOpLabelKeys,
  type TextFieldWidget,
  type TextOp,
  useBooleanFilterWidget,
  useRangeFilterWidget,
  useTextFilterWidget,
} from "./filters/filterForm";
export { headerFilterStickTop } from "./filters/FilterHeaderRow";
export {
  bindHeaderFilterDismiss,
  headerFilterFieldIsComplete,
  HeaderFilterOpenContext,
  type HeaderFilterOpenHost,
  HeaderFilterOpenProvider,
  type HeaderFilterSessionProps,
  useHeaderFilterOverlay,
  usePointerDismiss,
} from "./filters/headerFilterOverlay";
export {
  type ResolvedFilterOptions,
  useFilterOptions,
} from "./filters/useFilterOptions";
export {
  useFilterTreeChips,
  type UseFilterTreeChipsOptions,
} from "./filters/useFilterTreeChips";
export {
  type FindInTableState,
  useFindInTable,
  type UseFindInTableOptions,
} from "./find/useFindInTable";
export {
  GRID_CELL_ATTR,
  gridCellAttr,
  type GridFocusState,
  useGridFocus,
  type UseGridFocusOptions,
} from "./focus/useGridFocus";
export type { SidePanelEntry } from "./layout/SidePanelChrome";
export type {
  BaseDataTableProps,
  DirtyEdits,
  EditHistoryHandle,
  EditHistoryOptions,
  FeatureProps,
  SidePanelOptions,
  SummaryRowFn,
  ToolbarSlots,
} from "./props";
export type {
  ReactMobileCardField,
  ReactMobileCardModel,
  ReactMobileCardRenderer,
} from "./rows/mobileCard";
export {
  type HighlightedCell,
  type HighlightState,
  useHighlight,
} from "./rows/useHighlight";
export {
  type TableQuery,
  useServerData,
  type UseServerDataOptions,
} from "./source/useServerData";
export {
  type TableQueryHandler,
  useTableData,
  type UseTableDataOptions,
  type UseTableDataResult,
} from "./source/useTableData";
export {
  useDensityUrlState,
  type UseDensityUrlStateOptions,
  type UseDensityUrlStateResult,
} from "./url/useDensityUrlState";
export { type FeatureNotice, type FeatureNoticeKind } from "./useTableChrome";
export type { ActionAiOptions, OverlayDismissOptions } from "@adapttable/core";
export {
  type ServerFilterKeys,
  serverFilterKeys,
  type ServerFilterKeysInput,
} from "@adapttable/core";
export { serializeTableQuery } from "@adapttable/core";
/* ── URL state ─────────────────────────────────────────────────────── */

export {
  type ActiveFilterChip,
  type ChipLabelResolver,
} from "./filters/useActiveFilterChips";
export {
  defaultFrontendRowId,
  defaultSearchText,
  useFrontendData,
  type UseFrontendDataOptions,
} from "./source/useFrontendData";
export {
  useLocalFrontendData,
  type UseLocalFrontendDataOptions,
} from "./source/useLocalFrontendData";
export {
  type InfiniteQueryLike,
  type PageSelector,
  useQuerySource,
  type UseQuerySourceOptions,
} from "./source/useQuerySource";
export {
  createHistoryAdapter,
  createMemoryAdapter,
  getHistoryAdapter,
  type UrlStateAdapter,
} from "./url/adapter";
export {
  useColumnLayoutUrlState,
  type UseColumnLayoutUrlStateOptions,
  type UseColumnLayoutUrlStateResult,
} from "./url/useColumnLayoutUrlState";
export {
  useLocalTableViewState,
  type UseLocalTableViewStateOptions,
} from "./url/useLocalTableViewState";
export {
  SAVED_VIEW_VERSION,
  type SavedView,
  type SavedViewMigration,
  type SavedViewsStore,
  type SavedViewVisibility,
  useSavedViews,
  type UseSavedViewsOptions,
  type UseSavedViewsResult,
} from "./url/useSavedViews";
export {
  useTableUrlState,
  type UseTableUrlStateOptions,
  type UseTableUrlStateResult,
} from "./url/useTableUrlState";
/* ── Selection ─────────────────────────────────────────────────────── */
export {
  type ColumnLayoutState,
  type PinSide,
  type ReactUseColumnLayoutResult,
  useColumnLayout,
  type UseColumnLayoutOptions,
  type UseColumnLayoutResult,
} from "./columns/useColumnLayout";
export {
  type LayoutStorage,
  useColumnLayoutStorageState,
  type UseColumnLayoutStorageStateOptions,
  type UseColumnLayoutStorageStateResult,
} from "./columns/useColumnLayoutStorageState";
export {
  type HeaderSelectionState,
  type SelectionState,
  useSelection,
  type UseSelectionOptions,
} from "./selection/useSelection";
/* ── Hooks ─────────────────────────────────────────────────────────── */
export { type KitEnvironment } from "./hooks/kitEnvironment";
export {
  useInfiniteScroll,
  type UseInfiniteScrollOptions,
} from "./hooks/useInfiniteScroll";
export { useIsMobile } from "./hooks/useIsMobile";
export { useMediaQuery } from "./hooks/useMediaQuery";
export { usePrefersReducedMotion } from "./hooks/usePrefersReducedMotion";
/* ── Orchestrator ──────────────────────────────────────────────────── */
export {
  type CellElementProps,
  type RowElementProps,
  type SearchInputElementProps,
  type SortButtonElementProps,
  type TableElementProps,
  useDataTable,
  type UseDataTableOptions,
  type UseDataTableResult,
} from "./useDataTable/useDataTable";
export { useSearchInput } from "./useDataTable/useSearchInput";
/* ── Virtualization ───────────────────────────────────────────────── */
export {
  useTableVirtualization,
  type UseTableVirtualizationOptions,
} from "./virtual/windowForwards";
/* ── Types a main-entry signature names ────────────────────────────── */

/**
 * Six shapes the front door's own signatures hand back.
 *
 * v3 moved the adapter contracts to `@adapttable/react/adapter`; the main entry
 * gives its returned shapes distinct public names because a return type a
 * caller cannot name is a signature they cannot write down.
 */
export type {
  EditableCellActivateProps as EditableCellActivateControlProps,
  EditableCellButtonProps as EditableCellConflictButtonProps,
  EditableCellSlots as EditableCellControls,
} from "./editing/EditableCellGate";
export {
  type RowMutationHandlers,
  type RowMutationsState,
  useRowMutations,
  type UseRowMutationsOptions,
} from "./rows/rowMutations";
export {
  applyRowPin,
  type RowPinLabels,
  type RowPinningState,
  type RowPinSide,
  type RowPinState,
  useRowPinning,
} from "./rows/rowPinning";
export type { RowReorderState as TableRowReorderState } from "./rows/rowReorder";
export {
  applyRowReorder,
  datasetIndex,
  type RowReorderDecision,
  type RowReorderHandler,
  type RowReorderLabels,
  useRowReorder,
} from "./rows/rowReorder";
export {
  type RowExpansionState,
  useRowExpansion,
} from "./rows/useRowExpansion";
/* ── Hierarchical (tree) rows ──────────────────────────────────────── */
export {
  type NestedTable,
  type NestedTableDefaults,
  type NestedTableFor,
} from "./tree/nestedTable";
export {
  type LazyChildrenState,
  useLazyChildren,
  type UseLazyChildrenOptions,
} from "./tree/useLazyChildren";
export {
  type TreeExpansionState,
  useTreeExpansion,
} from "./tree/useTreeExpansion";
/* ── Inline cell editing ───────────────────────────────────────────── */
export type { TableBodyRegion } from "./chrome/tableChromeContract";
export type { ColumnDragRowAttrs } from "./columns/columnReorder";
export { flattenColumns } from "./columns/flattenColumnTree";
export type {
  PinLeads,
  PinnedCellStyle,
  PinOffset,
} from "./columns/useColumnLayout";
export {
  type BatchEditingState,
  type BatchRowEdit,
  useBatchEditing,
  type UseBatchEditingOptions,
} from "./editing/batchEditing";
export {
  type DirtyCellState,
  useDirtyCells,
  type UseDirtyCellsOptions,
} from "./editing/dirtyCells";
export {
  type EditableCellController,
  editableCellController,
  type EditableCellEditing,
  type EditableCellMode,
} from "./editing/editableCellController";
export {
  type EditableCellEditorCtrl,
  EditableCellGate,
  type EditableCellGateProps,
} from "./editing/EditableCellGate";
export {
  type EditConflict,
  type EditConflictChange,
  type EditConflictChoice,
  type EditConflictHandler,
  type EditConflictPolicy,
  type EditConflictState,
  liveRowChanged,
  type ReconcileLiveBatchEdit,
  type ReconcileLiveEdit,
  type ReconcileLiveRowEdit,
  useEditConflict,
} from "./editing/editConflict";
export {
  asBatchGesture,
  asGesture,
  type EditHistoryEntry,
  type EditHistoryState,
  useEditHistory,
  type UseEditHistoryOptions,
} from "./editing/editHistory";
export {
  type EditEvent,
  type EditEventHandler,
  type EditLifecycle,
  type EditUnit,
} from "./editing/editingEvents";
export {
  type MultiSelectEditorCheckboxProps,
  MultiSelectEditorChrome,
  type MultiSelectEditorChromeProps,
  type MultiSelectEditorSlots,
} from "./editing/MultiSelectEditorChrome";
export type { RowEditIcons } from "./editing/RowEditGate";
export {
  type RowEditDrafts,
  type RowEditingState,
  useRowEditing,
  type UseRowEditingOptions,
} from "./editing/rowEditing";
export {
  type CellSaveState,
  type CellSaveStatus,
  type FailedCellSave,
  useCellSaveState,
  type UseCellSaveStateOptions,
} from "./editing/saveState";
export {
  type CellEditingState,
  type CellEditKeyAction,
  type CellEditKeyOutcome,
  type CellEditNavigation,
  useCellEditing,
  type UseCellEditingOptions,
} from "./editing/useCellEditing";
export type { EditValidationState, RowValidator } from "./editing/validation";
export type {
  CellValidator,
  ValidationCheckResult,
  ValidationTarget,
} from "./editing/validation";
export {
  useEditValidation,
  type UseEditValidationOptions,
} from "./editing/validation";
export { SESSION_ATTR } from "./filters/headerFilterOverlay";
export {
  type GroupCollapseState,
  useGroupCollapse,
} from "./grouping/useGroupCollapse";
export {
  type GroupPagingState,
  useGroupPaging,
} from "./grouping/useGroupPaging";
export type { Slot } from "./state/slots";
export {
  useGroupCollapseUrlState,
  type UseGroupCollapseUrlStateOptions,
  type UseGroupCollapseUrlStateResult,
} from "./url/useGroupCollapseUrlState";
export {
  useRowPinningUrlState,
  type UseRowPinningUrlStateOptions,
  type UseRowPinningUrlStateResult,
} from "./url/useRowPinningUrlState";
export { type UrlSliceOptions, useUrlSlice } from "./url/useUrlSlice";
export type { SearchInputState } from "./useDataTable/useSearchInput";
export type { RowPairMeasurer } from "./virtual/measureRowPair";
export type { TableDensity, TableErrorState } from "@adapttable/core";
export type { PrintOptions } from "@adapttable/core";
export type { RowDetailOptions } from "@adapttable/core";
export type { CellSpanOptions } from "@adapttable/core";
export { URL_WRITE_DEBOUNCE_MS } from "@adapttable/core";

/* ── The core vocabulary every binding main entry serves ── */
export type { TableCore, TableCoreOptions } from "./useDataTable/useTableCore";
export type {
  ActionConfirm,
  AgentApprovalDecision,
  AgentApprovalOperation,
  AgentApprovalPending,
  AgentApprovalProposal,
  AgentProgress,
  Aggregatable,
  AggregatableConfig,
  AggregateFormatContext,
  AggregateName,
  AggregateOperation,
  AggregateOperationId,
  AggregateOrderedValue,
  ApprovalReview,
  ApprovalReviewItem,
  BatchEditHandler,
  BulkAction,
  BulkActionContext,
  CellConflictAsk,
  CellEdit,
  CellEditHandler,
  CellEditor,
  CellEditorOption,
  CellNavigationChannelsOptions,
  CellRange,
  CellSpanAppearance,
  CellSpanRequest,
  ColumnAiOptions,
  ColumnFilter,
  ColumnGroupRecord,
  ColumnGroupShow,
  ColumnMetadata,
  ColumnModel,
  ColumnModelEditor,
  ColumnModelFilter,
  Command,
  ConfirmHandler,
  ConfirmRequest,
  ContextMenuItem,
  ContextMenuRegionHandlers,
  ContextMenuTarget,
  CssProperties,
  CustomAggregateOperation,
  CustomCellEditorConflict,
  CustomCellEditorCtrl,
  CustomCellEditorRender,
  Direction,
  DisplayValue,
  EditableColumnLike,
  EditCommitSnapshot,
  EditCommitValidationFailure,
  EditingBundle,
  ExportAllControls,
  ExportAllResult,
  ExportCsvOptions,
  ExportPayload,
  ExportProgressState,
  ExportRowMeta,
  ExportRowRole,
  ExportTable,
  ExportViewEntry,
  ExportWriteContext,
  ExportWriter,
  ExtraFilters,
  ExtraRow,
  ExtraRowKind,
  FacetMap,
  FeatureHostState,
  FilterAiOptions,
  FilterDef,
  FilterEngine,
  FilterOption,
  FilterOptionsSource,
  FilterRuntime,
  FilterType,
  FilterTypeRegistry,
  FilterTypeSpec,
  FilterValue,
  GetCellSpan,
  GetCellSpanArgs,
  GridCell,
  GridFocusControllerOptions,
  GroupAggregateOps,
  GroupNode,
  GroupSort,
  KeyedVirtualization,
  NestedTableParent,
  PaginatedResponse,
  PaginationInfo,
  PaginationMode,
  PaginationSlot,
  PinnedRows,
  PinnedSummaryEntry,
  QueryAggregate,
  QueryCondition,
  QueryFilterGroup,
  QueryGroupRow,
  QuerySupport,
  RangeOp,
  RelativePreset,
  ResolvedPaginationMode,
  RowAction,
  RowActionsLayout,
  RowDragEvent,
  RowEditHandler,
  RowHeight,
  RowKeyEvent,
  RowReorderOptions,
  RowReorderSlot,
  RowReorderSnapshot,
  RowStyle,
  SavedViewsControllerOptions,
  SelectionStats,
  SortableValue,
  SortByOption,
  SortDirection,
  SortLevel,
  TableEngine,
  TableLabels,
  TableQueryParams,
  TableRuntime,
  TableRuntimeView,
  TableSource,
  TableSourceCapabilities,
  TableStateMutators,
  TableViewState,
  TableViewStateConfig,
  TableVirtualization,
  TreeEntry,
  VirtualTableRow,
} from "@adapttable/core";
export {
  applyRowPatches,
  rekeyRow,
  RowIdConflictError,
  updateRow,
} from "@adapttable/core";

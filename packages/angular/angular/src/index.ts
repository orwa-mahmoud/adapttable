/** Application signals, rendering declarations and feature contracts. @packageDocumentation */
export {
  type BulkActionRunnerOptions,
  type BulkActionRunnerState,
  injectBulkActionRunner,
} from "./actions/bulkActionRunner";
export {
  type ContextMenuController,
  injectContextMenu,
} from "./actions/contextMenu";
export { injectShortcuts, type UseShortcutsOptions } from "./actions/shortcuts";
export {
  aggregate,
  type AggregateOptions,
  type AggregateSpec,
  type SummaryRowFn,
} from "./aggregate/aggregate";
export {
  type TableAssistantAvatars,
  type TableAssistantFace,
  type TableAssistantNode,
  type TableAssistantProps,
} from "./assistant/assistantContracts";
export { type Attrs } from "./attrContracts";
export { AdaptCellTemplate } from "./cellTemplate";
export {
  type CellContext,
  type ColumnDef,
  type ColumnGroup,
  type ColumnInput,
  flattenColumns,
  type FooterContext,
  type HeaderContext,
  type Renderer,
  resolveColumns,
} from "./columnDef";
export {
  type ColumnDrag,
  type ColumnDragOptions,
  injectColumnDrag,
} from "./columns/columnDrag";
export {
  type ColumnLayout,
  columnLayoutFor,
  type ColumnLayoutOptions,
} from "./columns/columnLayout";
export type { ColumnLayoutDrawing } from "./columns/columnLayoutDrawing";
export {
  type ColumnHeaderEntry,
  groupedHeader,
  type GroupHeaderEntry,
  type HeaderEntry,
} from "./columns/groupedHeader";
export {
  type DataTable,
  type DataTableLeanOptions,
  type DataTableOptions,
  injectDataTable,
  injectDataTableLean,
  type SearchField,
  type SearchInput,
} from "./dataTable";
export {
  type DirtyCellsInjectOptions,
  type DirtyCellState,
  type DirtyEdits,
  injectDirtyCells,
} from "./editing/dirtyCells";
export {
  type EditableCellController,
  editableCellController,
  type EditableCellEditing,
  type EditableCellMode,
  type EditingBundle,
} from "./editing/editableCellController";
export {
  type EditConflict,
  type EditConflictChange,
  type EditConflictChoice,
  type EditConflictHandler,
  type EditConflictPolicy,
  type EditConflictState,
  injectEditConflict,
  injectLiveEditConflict,
  type LiveEditConflictInput,
  type LiveEditConflictOptions,
  type ReconcileLiveBatchEdit,
  type ReconcileLiveEdit,
  type ReconcileLiveRowEdit,
} from "./editing/editConflict";
export {
  type EditHistoryHandle,
  type EditHistoryOptions,
  injectEditHistory,
  type TableEditHistoryProps,
} from "./editing/editHistory";
export { EDIT_HISTORY_IMPLEMENTATION } from "./editing/editHistoryImplementation";
export type { EditHistoryWiring } from "./editing/editHistoryWiring";
export {
  type BatchEditHandler,
  type BatchEditingInjectOptions,
  type CellEditHandler,
  type CellEditingInjectOptions,
  injectBatchEditing,
  injectCellEditing,
  injectRowEditing,
  type RowEditHandler,
  type RowEditingInjectOptions,
} from "./editing/editing";
export { editingBundleFor } from "./editing/editingBundle";
export { EDITING_VIEW_CODE, type EditingView } from "./editing/editingView";
export {
  type CellSaveStateInjectOptions,
  injectCellSaveState,
} from "./editing/saveState";
export {
  type EditValidationInjectOptions,
  injectEditValidation,
} from "./editing/validation";
export {
  type ExportContext,
  type ExportCsvHandlerOptions,
  injectExportCsv,
  injectExportHandler,
} from "./export/exportHandler";
export { tableExport, type TableExportInput } from "./export/tableExport";
export {
  ADAPTTABLE_FEATURES,
  type AdaptTableFeature,
  extendFeature,
  featureImplementation,
  featureOptionsOf,
  provideAdaptTableFeatures,
  type SlotComponent,
  tableFeaturesOf,
} from "./featureHost";
export {
  type CardsImplementation,
  type EditHistoryImplementation,
  FEATURE_IMPLEMENTATIONS,
  type FindInTableImplementation,
  type GroupingImplementation,
  type GroupingPanelImplementation,
  type RowPinningImplementation,
  type RowReorderImplementation,
  type SearchImplementation,
  type TreeImplementation,
  type VirtualizeImplementation,
} from "./featureImplementations";
export {
  createFeatureResources,
  type FeatureMountContext,
  type FeatureResources,
  mountTableFeatures,
} from "./featureLifecycle";
export {
  ADAPTTABLE_FEATURE_STATE,
  createFeatureState,
  type FeatureState,
  injectFeatureState,
} from "./featureState";
export { activeFilterChipsFor } from "./filters/activeFilterChips";
export {
  booleanFilterFor,
  filterChipsFor,
  type FilterOptionsState,
  filterRuntimeFor,
  type FilterRuntimeOptions,
  injectFilterOptions,
  rangeFilterFor,
  type TableFilters,
  textFilterFor,
} from "./filters/filters";
export { filterTreeChips } from "./filters/filterTreeChips";
export { injectHeaderFilterOverlay } from "./filters/headerFilterOverlay";
export { type FindInTableOptions, injectFindInTable } from "./find/findInTable";
export { FIND_IN_TABLE_IMPLEMENTATION } from "./find/findInTableImplementation";
export {
  findMarkAttrs,
  injectFindFocus,
  injectFindScroll,
  injectFindShortcut,
  injectFindWindowScroll,
} from "./find/findMarks";
export { ADAPTTABLE_FIND_STATE } from "./find/findState";
export type { FindWiring } from "./find/findWiring";
export {
  type GridFocus,
  type GridFocusInjectOptions,
  injectGridFocus,
} from "./focus/gridFocus";
export {
  statusStrip,
  type StatusStripInput,
  type StatusStripProps,
} from "./focus/statusStrip";
export {
  type GroupCollapseOptions,
  type GroupCollapseState,
  injectGroupCollapse,
} from "./grouping/groupCollapse";
export { GROUPED_LAYOUT, type GroupedLayout } from "./grouping/groupedLayout";
export {
  groupHeaders,
  type GroupHeadersInput,
  type GroupHeaderSlots,
} from "./grouping/groupHeaders";
export { groupingModel } from "./grouping/groupingModel";
export { groupingPanelModel } from "./grouping/groupingPanelModel";
export {
  type GroupPagingOptions,
  type GroupPagingState,
  injectGroupPaging,
} from "./grouping/groupPaging";
export { injectIsMobile, type IsMobileOptions } from "./hooks/isMobile";
export { injectElementId, nextElementId } from "./hooks/elementId";
export { injectMediaQuery, reusesServerRender } from "./hooks/mediaQuery";
export {
  ADAPTTABLE_KIT_MOTION_OFF,
  injectPrefersReducedMotion,
} from "./hooks/prefersReducedMotion";
export type { InjectorOptions } from "./injectorOptions";
export { type DataTableClassNames } from "./layout/dataTableClassNames";
export {
  FEATURE_NOTICES,
  type FeatureNoticesImplementation,
} from "./layout/featureNotices";
export {
  SURFACE_EDITING,
  SURFACE_GRID,
  SURFACE_GROUPING,
  SURFACE_HANDLES,
  SURFACE_OCCUPIED,
  type SurfaceHandles,
  type SurfaceOccupation,
} from "./layout/surfaceChannels";
export {
  type DensityOptions,
  type DensityState,
  injectDensity,
  injectFullscreen,
} from "./layout/toolbar";
export {
  COLUMN_MENU_TOOLBAR_STATE,
  DENSITY_TOOLBAR_STATE,
  type DensityToolbar,
  EXPORT_TOOLBAR_STATE,
  type ExportToolbar,
  FULLSCREEN_TOOLBAR_STATE,
  type FullscreenToolbar,
  injectDensityToolbar,
  injectExportToolbar,
  injectFullscreenToolbar,
  injectPrintToolbar,
  injectUndoRedoToolbar,
  PRINT_TOOLBAR_STATE,
  type PrintToolbar,
  SAVED_VIEWS_TOOLBAR_STATE,
  UNDO_REDO_TOOLBAR_STATE,
  type UndoRedoToolbar,
} from "./layout/toolbarState";
export {
  type ChangedCellFlash,
  type ChangedCellFlashOptions,
  injectChangedCellFlash,
} from "./rows/changedCellFlash";
export { type Highlight, injectHighlight } from "./rows/highlight";
export {
  type MobileCardContext,
  type MobileCardField,
  type MobileCardRenderer,
} from "./rows/mobileCard";
export {
  type RowActionsContext,
  type RowActionsRenderer,
} from "./rows/rowActions";
export {
  rowActionsModel,
  type RowActionsRuntime,
} from "./rows/rowActionsModel";
export {
  injectRowExpansion,
  type RowExpansionOptions,
  type RowExpansionState,
} from "./rows/rowExpansion";
export {
  injectRowMutations,
  type RowMutationHandlers,
  type RowMutationsOptions,
} from "./rows/rowMutations";
export {
  injectRowPinning,
  type RowPinLabels,
  type RowPinningOptions,
  type RowPinningState,
  type RowPinSide,
} from "./rows/rowPinning";
export { rowPinningModel } from "./rows/rowPinningModel";
export { rowReorderModel } from "./rows/rowReorderModel";
export type { SelectionTree } from "./selection/branches";
export {
  injectSelection,
  type RowSelection,
  type SelectionInjectOptions,
} from "./selection/selection";
export { selectionModel } from "./selection/selectionModel";
export {
  ADAPTTABLE_SLOT_TABLE,
  type SlotFills,
  type SlotTable,
} from "./slotContracts";
export {
  type FrontendDataOptions,
  injectFrontendData,
} from "./source/frontendData";
export {
  injectLocalFrontendData,
  type LocalFrontendDataOptions,
} from "./source/localFrontendData";
export {
  type InfiniteQuerySignals,
  injectQuerySource,
  type QuerySourceOptions,
} from "./source/querySource";
export {
  injectServerData,
  type ServerDataOptions,
  type TableQueryHandler,
} from "./source/serverData";
export {
  injectTableData,
  type TableDataOptions,
  type TableDataResult,
} from "./source/tableData";
export {
  injectTableDataLean,
  type TableDataLeanOptions,
} from "./source/tableDataLean";
export {
  type ExternalStore,
  fromStore,
  type FromStoreOptions,
  type MaybeSignal,
  type MaybeSignalOptional,
  readMaybe,
} from "./store";
export { TABLE_STORE } from "./tableStore";
export {
  injectLazyChildren,
  type LazyChildrenInjectOptions,
  type LazyChildrenState,
} from "./tree/lazyChildren";
export {
  type NestedTable,
  type NestedTableContext,
  type NestedTableFor,
  type RowDetailContext,
} from "./tree/nestedTableContracts";
export type { TreeCellRequest, TreeDrawing } from "./tree/treeDrawing";
export {
  injectTreeExpansion,
  type TreeExpansionOptions,
  type TreeExpansionState,
} from "./tree/treeExpansion";
export { treeModel } from "./tree/treeModel";
export {
  type ColumnLayoutUrlState,
  type ColumnLayoutUrlStateOptions,
  injectColumnLayoutUrlState,
} from "./url/columnLayoutUrlState";
export {
  type DensityUrlState,
  type DensityUrlStateOptions,
  injectDensityUrlState,
} from "./url/densityUrlState";
export {
  type GroupCollapseUrlState,
  type GroupCollapseUrlStateOptions,
  injectGroupCollapseUrlState,
} from "./url/groupCollapseUrlState";
export {
  injectLocalTableViewState,
  type LocalTableViewStateOptions,
} from "./url/localTableViewState";
export {
  injectRowPinningUrlState,
  type RowPinningUrlState,
} from "./url/rowPinningUrlState";
export {
  injectSavedViews,
  type SavedViewsOptions,
  type SavedViewsState,
} from "./url/savedViews";
export {
  ADAPTTABLE_URL_ADAPTER,
  injectTableUrlState,
  injectTableUrlStateFor,
  type TableUrlState,
  type TableUrlStateOptions,
  urlAdapterFor,
} from "./url/tableUrlState";
export {
  injectUrlSlice,
  type UrlSlice,
  type UrlSliceOptions,
} from "./url/urlSlice";
export {
  ADAPTTABLE_VIEW_BODY,
  type ViewBodyOutlet,
  type ViewsAttachInput,
  type ViewsImplementation,
  type ViewsRuntime,
  type ViewsStateInput,
} from "./views/contracts";
export type {
  ResizableVirtualizer,
  RowPairMeasurer,
  RowPairMeasurerOptions,
} from "./virtual/measureRowPair";
export type {
  KeyedVirtualizationOptions,
  TableVirtualizationOptions,
} from "./virtual/tableVirtualization";
export { withFeatureImplementation } from "./withFeatureImplementation";
export {
  ensureWindowMath,
  injectKeyedVirtualization,
  injectKeyedVirtualizer,
  injectRowPairMeasurer,
  injectTableVirtualization,
  injectTableVirtualizer,
} from "@adapttable/angular/window";
export type { PrintOptions } from "@adapttable/core";
export type { RowDetailOptions } from "@adapttable/core";
export type { CellSpanOptions } from "@adapttable/core";
export {
  type ActionAiOptions,
  type ActiveFilterChip,
  type AgentApprovalDecision,
  type AgentApprovalOperation,
  type AgentApprovalProposal,
  applyRowPatches,
  type ApprovalReview,
  type ApprovalReviewItem,
  type BatchEditingState,
  type BatchRowEdit,
  type BulkAction,
  type CellEditingState,
  type CellNavigationChannelsOptions,
  type CellRange,
  type CellSpanAppearance,
  type ColumnGroupRecord,
  type ColumnLayoutState,
  type Command,
  type ConfirmHandler,
  type ContextMenuItem,
  type ContextMenuRegionHandlers,
  type ContextMenuTarget,
  createMemoryAdapter,
  type Direction,
  type EditEvent,
  type EditEventHandler,
  type EditHistoryState,
  type EditLifecycle,
  type EditUnit,
  type ExportCsvOptions,
  type ExtraFilters,
  type ExtraRow,
  type FacetMap,
  type FilterDef,
  type FilterFormSource,
  type FilterOption,
  type FilterRuntime,
  type FilterTypeRegistry,
  type FilterTypeSpec,
  type FilterValue,
  type GetCellSpan,
  type GridCell,
  type GroupSort,
  type KeyedVirtualization,
  type NestedTableDefaults,
  type NestedTableParent,
  type PaginatedResponse,
  type PaginationInfo,
  type PaginationMode,
  type PaginationSlot,
  type PinnedRows,
  type PinOffset,
  type PinSide,
  type QueryAggregate,
  type QuerySupport,
  type RangeOp,
  rekeyRow,
  type RelativePreset,
  type RowAction,
  type RowActionsLayout,
  type RowEditingState,
  type RowHeight,
  RowIdConflictError,
  type RowReorderHandler,
  type RowReorderOptions,
  type RowStyle,
  type SavedView,
  type SavedViewsControllerOptions,
  type SelectionStats,
  type ServerFilterKeys,
  serverFilterKeys,
  type ServerFilterKeysInput,
  type Shortcut,
  type SortByOption,
  type SortDirection,
  type TableDensity,
  type TableLabels,
  type TableQuery,
  type TableQueryParams,
  type TableSource,
  type TableVirtualization,
  type TextOp,
  type TreeEntry,
  updateRow,
  type UrlStateAdapter,
  type VirtualTableRow,
} from "@adapttable/core";
export { URL_WRITE_DEBOUNCE_MS } from "@adapttable/core";
export {
  type ChromeBodyRegion,
  type ExportHandlerState,
  type FeaturePatch,
  type FeatureRender,
  type FeatureSlotKey,
  type FeatureStateKey,
  type FindInTableState,
  type FullscreenState,
  type HeaderSelectionState,
  type RowEditIcons,
  type RowMutationsState,
  type RowPinState,
  type SelectionState,
  type SidePanelEntry,
  type TableAssistantBoundary,
  type TableAssistantPresentation,
  type TableRuntime,
  type TableRuntimeView,
} from "@adapttable/core/binding";

/* ── The core vocabulary every binding main entry serves ── */
export {
  type AngularComputedColumnSpec,
  computedColumn,
} from "./columns/computed";
export type {
  ActionConfirm,
  AgentApprovalPending,
  AgentProgress,
  Aggregatable,
  AggregatableConfig,
  AggregateFormatContext,
  AggregateName,
  AggregateOperation,
  AggregateOperationId,
  AggregateOrderedValue,
  BooleanChoice,
  BooleanFieldWidget,
  BulkActionContext,
  BulkActionOutcome,
  CellConflictAsk,
  CellEdit,
  CellEditKeyAction,
  CellEditKeyOutcome,
  CellEditNavigation,
  CellEditor,
  CellEditorOption,
  CellSaveState,
  CellSaveStatus,
  CellSpanRequest,
  CellValidator,
  ChecklistValue,
  ChipLabelResolver,
  ColumnAiOptions,
  ColumnDragRowAttrs,
  ColumnFilter,
  ColumnGroupShow,
  ColumnMetadata,
  ColumnModel,
  ColumnModelEditor,
  ColumnModelFilter,
  ConfirmRequest,
  CssProperties,
  CustomAggregateOperation,
  CustomCellEditorConflict,
  CustomCellEditorCtrl,
  CustomCellEditorRender,
  DateOp,
  DisplayValue,
  EditableCellEditorCtrl,
  EditableColumnLike,
  EditCommitSnapshot,
  EditCommitValidationFailure,
  EditHistoryEntry,
  EditValidationState,
  ExportAllControls,
  ExportAllResult,
  ExportPayload,
  ExportProgressState,
  ExportRowMeta,
  ExportRowRole,
  ExportTable,
  ExportViewEntry,
  ExportWriteContext,
  ExportWriter,
  ExtraRowKind,
  FailedCellSave,
  FeatureHostState,
  FeatureNotice,
  FeatureNoticeKind,
  FilterAiOptions,
  FilterEngine,
  FilterOptionsSource,
  FilterType,
  GetCellSpanArgs,
  GridFocusControllerOptions,
  GroupAggregateOps,
  GroupNode,
  HeaderFilterOpenHost,
  HighlightedCell,
  InfiniteQueryLike,
  LayoutStorage,
  NumberOp,
  OverlayDismissOptions,
  PageSelector,
  PinLeads,
  PinnedCellStyle,
  PinnedSummaryEntry,
  QueryCondition,
  QueryFilterGroup,
  QueryGroupRow,
  RangeFieldWidget,
  RangeOpArity,
  RangeOpLabelKeys,
  ResolvedPaginationMode,
  RowDragEvent,
  RowEditDrafts,
  RowKeyEvent,
  RowReorderDecision,
  RowReorderLabels,
  RowReorderSlot,
  RowReorderSnapshot,
  RowValidator,
  SavedViewMigration,
  SavedViewsStore,
  SavedViewVisibility,
  SortableValue,
  SortLevel,
  TableEngine,
  TableErrorState,
  TableSourceCapabilities,
  TableStateMutators,
  TableViewState,
  TableViewStateConfig,
  TextFieldWidget,
  UseColumnLayoutResult,
  ValidationCheckResult,
  ValidationTarget,
} from "@adapttable/core";
export {
  applyRowPin,
  applyRowReorder,
  bindHeaderFilterDismiss,
  createHistoryAdapter,
  datasetIndex,
  defaultFrontendRowId,
  defaultSearchText,
  getHistoryAdapter,
  GRID_CELL_ATTR,
  gridCellAttr,
  headerFilterFieldIsComplete,
  listFilterValues,
  SAVED_VIEW_VERSION,
  serializeTableQuery,
} from "@adapttable/core";

/**
 * The adapter machinery, framework-neutral — `@adapttable/core/binding`.
 *
 * Column-group, extra-row, pinned-row, row-span, row-style and column-menu
 * math that every kit's rendering shares. `@adapttable/react/adapter` re-exports
 * all of it beside the React-bound helpers, and is where an adapter imports
 * it from; this entry is the React-free half that binding is built on.
 *
 * @packageDocumentation
 */
export type {
  CommandPaletteChromeProps,
  CommandPaletteInputProps,
  CommandPaletteItemProps,
  CommandPaletteSlots,
  CommandPaletteSurfaceProps,
} from "./actions/commandPaletteContract";
export type {
  ContextMenuChromeProps,
  ContextMenuItemProps,
  ContextMenuSlots,
  ContextMenuSurfaceProps,
} from "./actions/contextMenuContract";
export { isDangerColor } from "./actions/dangerColor";
export {
  AGENT_ALWAYS_ALLOW_STATE,
  AGENT_APPROVAL_STATE,
  AGENT_PROGRESS_STATE,
  AGENT_VIEW_STATE,
  type AgentAlwaysAllowState,
  type AgentApprovalButtonProps,
  type AgentApprovalListProps,
  type AgentApprovalProps,
  type AgentApprovalSlots,
  type AgentViewState,
  type ApprovalReviewSlots,
} from "./approval/agentApprovalContract";
export {
  type ApprovalArgumentPair,
  approvalArgumentPairs,
  approvalProposalText,
  type ApprovalReview,
  approvalReview,
  type ApprovalReviewItem,
  approvalValueText,
} from "./approval/approvalReview";
export {
  assistantActionsName,
  assistantBadgeTone,
  assistantComposerState,
  assistantInitials,
  assistantLauncherName,
  assistantProgressText,
  assistantQuestion,
  assistantReceiptDetail,
  assistantReceiptHeadline,
  assistantReceiptNeedsSave,
  assistantReceiptWhere,
  assistantRejoinable,
  assistantShownReceipts,
  assistantUndoReason,
  assistantUndoTurnLabel,
  assistantVoicePlaceholder,
  assistantWithGreeting,
  assistantWorkingText,
  type TableAssistantBadgeTone,
  type TableAssistantComposerState,
} from "./assistant/assistantModel";
export {
  ASSISTANT_FLOATING_MIN_WIDTH,
  ASSISTANT_LAUNCHER_MARK_STYLE,
  ASSISTANT_LAUNCHER_WAITING_STYLE,
  assistantButtonStyle,
  assistantFloatingFits,
  assistantFloatingStyle,
  assistantLauncherStyle,
  type TableAssistantControlStyle,
  type TableAssistantPlacement,
} from "./assistant/assistantPlacement";
export type {
  TableAssistantAvatars,
  TableAssistantBadgeProps,
  TableAssistantBoundary,
  TableAssistantButtonProps,
  TableAssistantComposerProps,
  TableAssistantFace,
  TableAssistantLanguageChipProps,
  TableAssistantMenuItem,
  TableAssistantMenuProps,
  TableAssistantPanelProps,
  TableAssistantPresentation,
  TableAssistantProps,
  TableAssistantSheetProps,
  TableAssistantSlots,
  TableAssistantWindowProps,
} from "./assistant/assistantSlots";
export {
  assistantIsBusy,
  assistantIsUsable,
  type TableAssistantAllowanceView,
  type TableAssistantMessageView,
  type TableAssistantProgressView,
  type TableAssistantQuestionOption,
  type TableAssistantQuestionView,
  type TableAssistantReceiptSubject,
  type TableAssistantReceiptView,
  type TableAssistantResumableView,
  type TableAssistantSuggestionView,
  type TableAssistantUndoView,
  type TableAssistantView,
} from "./assistant/assistantView";
export type {
  SpeechInputHandle,
  SpeechInputState,
  SpeechInputStatus,
} from "./assistant/speechView";
export type {
  ColumnGroupToggleButtonProps,
  ColumnGroupToggleProps,
  ColumnGroupToggleSlots,
} from "./columns/columnGroupToggleContract";
export {
  columnMenuActions,
  filterColumnMenuRows,
  hideAllColumns,
  resetColumnLayout,
  showAllColumns,
  unpinAllColumns,
} from "./columns/columnMenuModel";
export {
  applyCollapsedColumnGroups,
  flattenColumnTree,
} from "./columns/columnTree";
export {
  COLUMN_GROUP_ID_SEP,
  COLUMN_GROUP_RENDER_PREFIX,
  COLUMN_GROUP_STUB_PREFIX,
  COLUMN_GROUP_STUB_WIDTH,
  columnGroupHeaderCaption,
  columnGroupId,
  columnGroupPath,
  columnGroupStubStyle,
  groupedHeaderAlign,
  groupedHeaderCellStyle,
  groupedHeaderChildRule,
  groupedHeaderLabelStyle,
  type HeaderGroupCell,
  headerGroupRow,
  headerGroupRows,
  type HtmlGroupedHeaderCell,
  htmlGroupedHeaderPlan,
  isColumnGroupRenderKey,
  isColumnGroupStubKey,
  isColumnGroupSummaryKey,
  toggleCollapsedColumnGroup,
} from "./columns/headerGroups";
export type {
  BatchEditEntry,
  BatchEditHandler,
  BatchEditingState,
} from "./editing/batchEditing";
export type {
  EditableCellActivateProps,
  EditableCellButtonProps,
  EditableCellSlots,
} from "./editing/editableCellContract";
export type {
  RowEditConflict,
  RowEditControlsOptions,
} from "./editing/editingGate";
export type {
  MultiSelectEditorCheckboxProps,
  MultiSelectEditorSlots,
} from "./editing/multiSelectEditorContract";
export type {
  BatchEditBarProps,
  BatchEditBarSlots,
  BatchEditButtonProps,
  RowEditActionsProps,
  RowEditActionsSlots,
  RowEditButtonProps,
  RowEditIcons,
} from "./editing/rowEditContract";
export type {
  RowEditDrafts,
  RowEditHandler,
  RowEditingState,
} from "./editing/rowEditing";
export type {
  ExportProgressAction,
  ExportProgressChromeProps,
  ExportProgressDownload,
  ExportProgressSlots,
  ExportProgressSurfaceSlotProps,
} from "./export/exportProgressContract";
export {
  drawnSlotFills,
  type FeatureRender,
  type FeatureSlotKey,
  featureSlotKey,
  type FeatureStateKey,
  featureStateKey,
  isTableState,
  type OrderedContribution,
  orderedContributions,
  type PlainSlotKey,
  type RowSlotKey,
  rowSlotKey,
  type SlotFill,
  slotFillsOf,
  slotRender,
  tableStateKey,
} from "./features/featureKeys";
export {
  type FeatureRegistration,
  type FeatureRegistrationPlan,
  invokeCleanups,
  planFeatureRegistration,
  preferLastById,
  projectFeatureHosts,
  type RegisteredFeature,
} from "./features/featureRegistration";
export { createFillsKeeper, type SlotFillMap } from "./features/keptFills";
export {
  createFeatureHost,
  disposeFeatureHost,
  EMPTY_FEATURE_HOST,
  type FeatureSetup,
  LiveFeatureHost,
} from "./features/liveFeatureHost";
export {
  type LiveStage,
  type LiveStageDependencies,
  type LiveStageKey,
  liveStageKey,
  type LiveStagePhase,
  liveStagesOf,
  orderLiveStages,
} from "./features/liveStages";
export { deriveRuntimeOperations } from "./features/runtimeOperations";
export {
  ACTIVE_FILTER_CHIPS,
  AGENT_APPROVAL,
  BATCH_EDIT_BAR,
  BULK_BAR,
  type BulkBarSlotProps,
  type CellNavLiveSlotProps,
  CHROME_BODY,
  type ChromeBodyDraw,
  type ChromeBodySlotProps,
  type ChromeExtraDraw,
  type ChromeExtraSlotProps,
  type ChromeStageKey,
  COLUMN_GROUP_TOGGLE,
  COLUMN_HEADER_RENAME,
  COLUMN_LAYOUT_LIVE,
  COLUMN_MENU,
  COLUMN_SELECT,
  type ColumnHeaderRenameSlotProps,
  COMMAND_PALETTE,
  COMMAND_PALETTE_LIVE,
  CONTEXT_MENU,
  CONTEXT_MENU_LIVE,
  type ContextMenuLiveSlotProps,
  EDIT_HISTORY_STAGE,
  EDITABLE_CELL,
  type EditableCellSlotProps,
  EDITING_LIVE,
  EXPAND_TOGGLE,
  type ExpandToggleSlotProps,
  EXPANSION_LIVE,
  type ExportLiveSlotProps,
  FILL_HANDLE,
  type FillHandleCellSlotProps,
  FILTER_CHIPS_LIVE,
  FILTER_DRAWER,
  FILTER_HEADER,
  FILTER_POPOVER,
  type FilterOverlaySlotProps,
  FILTERS_CONTROL,
  FILTERS_FORM,
  FIND_BAR,
  type FindLiveSlotProps,
  type FullscreenLiveSlotProps,
  GRID_FOCUS_ANNOUNCER,
  type GridFocusAnnouncerSlotProps,
  GROUP_HEADER_CARD,
  GROUP_HEADER_ROW,
  type GroupHeaderCardSlotProps,
  type GroupHeaderRowSlotProps,
  GROUPING_LIVE,
  GROUPING_PANEL,
  KEYED_WINDOW,
  type KeyedWindowSlotProps,
  PINNING_LIVE,
  ROW_ACTIONS_LIVE,
  ROW_EDIT_ACTIONS,
  ROW_REORDER_ANNOUNCER,
  ROW_REORDER_BUTTONS,
  ROW_REORDER_HANDLE,
  SAVED_VIEWS,
  type SavedViewsSlotProps,
  SELECTION_LIVE,
  type SelectionStatsLiveSlotProps,
  SIDE_PANEL,
  STATUS_BAR,
  TABLE_ASSISTANT,
  TABLE_LINK_STAGE,
  TOOLBAR_EXTRAS,
  type ToolbarEntrySlotProps,
  TREE_CELL,
  TREE_LIVE,
  TREE_TOGGLE,
  VIEW_BODY,
  type ViewBodyDraw,
  type ViewBodySlotProps,
  VIEWS_LIVE,
} from "./features/slotContract";
export type { TableRuntime, TableRuntimeView } from "./features/tableRuntime";
export type {
  ActiveFilterChip,
  ActiveFilterChipsSlotProps,
} from "./filters/activeFilterChips";
export type {
  ChecklistButtonProps,
  ChecklistCheckboxProps,
  ChecklistClassNames,
  ChecklistFilterProps,
  ChecklistSearchProps,
  ChecklistSlots,
} from "./filters/checklistContract";
export { FILTER_ENGINE } from "./filters/filterEngineKey";
export type {
  FilterHeaderClassNames,
  FilterHeaderControlProps,
  FilterHeaderMultiProps,
  FilterHeaderOption,
  FilterHeaderRangeProps,
  FilterHeaderRowProps,
  FilterHeaderSearchProps,
  FilterHeaderSelectProps,
  FilterHeaderSlots,
} from "./filters/filterHeaderContract";
export type {
  FilterTreeBuilderProps,
  FilterTreeButtonProps,
  FilterTreeClassNames,
  FilterTreeDisclosureProps,
  FilterTreeInputProps,
  FilterTreeOption,
  FilterTreeSelectProps,
  FilterTreeSlots,
} from "./filters/filterTreeContract";
export type {
  FindBarProps,
  FindBarSlots,
  FindButtonKind,
  FindButtonProps,
  FindInTableState,
  FindSearchProps,
} from "./find/findBarContract";
export type {
  ColumnSelectCheckboxChromeProps,
  ColumnSelectCheckboxProps,
  ColumnSelectSlots,
} from "./focus/columnSelectContract";
export type {
  FillHandleSlotProps,
  FillHandleSlots,
} from "./focus/fillHandleContract";
export type {
  SelectionStatPart,
  SelectionStatsChromeProps,
  SelectionStatsSlotProps,
  SelectionStatsSlots,
} from "./focus/selectionStatsContract";
export type {
  StatusBarChromeProps,
  StatusBarItem,
  StatusBarSlotProps,
  StatusBarSlots,
} from "./focus/statusBarContract";
export type {
  GroupingPanelAggregationItemProps,
  GroupingPanelAggregationRemoveProps,
  GroupingPanelChecklistOption,
  GroupingPanelChecklistProps,
  GroupingPanelChipProps,
  GroupingPanelDropZoneProps,
  GroupingPanelOption,
  GroupingPanelRemoveZoneProps,
  GroupingPanelRestoreProps,
  GroupingPanelSelectProps,
  GroupingPanelSlotProps,
  GroupingPanelSlots,
  GroupingPanelSurfaceProps,
} from "./grouping/groupingPanelContract";
export { GROUPING_PANEL_STATE } from "./grouping/groupingPanelKey";
export type {
  GroupMoreButtonProps,
  GroupMoreButtonSlotProps,
  GroupMoreButtonSlots,
  GroupMoreScope,
} from "./grouping/groupMoreContract";
export {
  cellAttributes,
  type ChromeBodySlot,
  type ChromeCellSizing,
  type ChromeColumnPlan,
  chromeColumnPlan,
  type ChromeExtraSlot,
  type ChromeGroupEntry,
  type ChromeGroupSlot,
  type ChromeRowSlot,
  type ChromeSortState,
  type ChromeVirtualPadSlot,
  columnAriaSort,
  columnTextAlign,
  DESKTOP_ACTIONS_WIDTH,
  DESKTOP_EXPANSION_WIDTH,
  DESKTOP_RESIZE_HANDLE_STYLE,
  DESKTOP_SELECTION_WIDTH,
  type DesktopBodyPinStyle,
  desktopBodyPinStyle,
  desktopChromeMetrics,
  type DesktopChromeWidths,
  desktopDetailMeasureRef,
  desktopEdgeHeadPin,
  desktopHasPinned,
  type DesktopHeadCellGeometry,
  desktopHeadCellGeometry,
  desktopPinSignature,
  desktopRowMeasureRef,
  type DesktopScrollBoxStyle,
  desktopScrollBoxStyle,
  extraRowCoveredSlots,
  headerCellAttributes,
  headerRowAttributes,
  type MeasuredRailWidths,
  observeRailWidths,
  observeScrollBoxWidth,
  pinnedRowIds,
  type RailInsets,
  readRailWidths,
  rowAttributes,
  type RowPairMeasurer,
  searchInputAttributes,
  sortButtonAttributes,
  sortIndexOf,
  sortLevelOf,
  sourceWindowStart,
  tableAttributes,
} from "./layout/chromeModel";
export {
  type AssemblyFns,
  bodyCellsHaveRowSpan,
  cellsForRow,
  columnSelectLabel,
  extraHostFillStyle,
  pinnedRowCellStyle,
  pinnedRowPart,
  pinnedRowSticky,
  REORDER_COLUMN_WIDTH,
  resolveRowStyle,
  rowPinSignature,
  rowReorderDropCellStyle,
  rowReorderDropStyle,
  rowReorderSignature,
  rowSpanSignature,
  rowStyleSignature,
} from "./layout/leanAssembly";
export type {
  SidePanelChromeProps,
  SidePanelCloseProps,
  SidePanelFrameProps,
  SidePanelSide,
  SidePanelSlots,
  SidePanelTabProps,
} from "./layout/sidePanelContract";
export type {
  PivotAddProps,
  PivotAggProps,
  PivotFieldProps,
  PivotPanelChromeProps,
  PivotPanelSlots,
  PivotPanelSurfaceProps,
  PivotZoneProps,
} from "./pivot/pivotPanelContract";
export { type BodyCell, cellSpanMark, resolveCellSpan } from "./rows/cellSpan";
export {
  type CellSpanRequest,
  type GetCellSpan,
  type GetCellSpanArgs,
} from "./rows/cellSpan";
export {
  EXTRA_OVER_SPAN_ROW_STYLE,
  EXTRA_OVER_SPAN_STYLE,
  EXTRA_ROW_PARTS,
  extraCountBeforeRowIds,
  extraCoveredTableSlots,
  extraRowsForSection,
  extraUncoveredColSpans,
  inflateBodyCellRowSpans,
  insertExtraRows,
  insertExtrasBeforeRows,
  isExtraEntry,
} from "./rows/extraRows";
export {
  orderedCardEntries,
  PINNED_BOTTOM_PART,
  PINNED_TOP_PART,
  pinnedRowStickyStyle,
} from "./rows/pinnedRowChrome";
export type { RowPositions } from "./rows/rowPositions";
export { rowPositions } from "./rows/rowPositions";
export { resolveRowHeight } from "./rows/rowPresentation";
export type {
  RowMoveConfirmationProps,
  RowMoveMenuItemProps,
  RowMoveMenuSlotProps,
  RowReorderButtonsProps,
  RowReorderButtonsSlots,
  RowReorderHandleProps,
  RowReorderHandleSlotProps,
  RowReorderHandleSlots,
  RowReorderMoveButtonProps,
} from "./rows/rowReorderContract";
export type {
  TreeCellProps,
  TreeToggleButtonProps,
  TreeToggleProps,
  TreeToggleSlots,
} from "./tree/treeToggleContract";
export type {
  SavedViewControlKey,
  SavedViewRowControl,
  SavedViewsPanelChromeProps,
  SavedViewsPanelEmptyProps,
  SavedViewsPanelInputProps,
  SavedViewsPanelRowProps,
  SavedViewsPanelSlots,
  SavedViewsPanelSurfaceProps,
} from "./url/savedViewsPanelContract";
export { rowSourceIndex } from "./virtual/virtualTableModel";

/**
 * The member types the signatures above hand back, so a consumer of this
 * entry can name every part of what it returns.
 */
export {
  type ContrastRules,
  ensureForcedColorsStyles,
} from "./a11y/forcedColors";
export type { Command } from "./actions/commandRegistry";
export type { ConfirmHandler } from "./actions/confirm";
export type { ConfirmRequest } from "./actions/confirm";
export type {
  ContextMenuItem,
  ContextMenuTarget,
} from "./actions/contextMenuModel";
export type { ContextMenuPoint } from "./actions/contextMenuOpenController";
export type {
  Aggregatable,
  AggregatableConfig,
  AggregateOperation,
  CustomAggregateOperation,
  ResolvedAggregateOperation,
} from "./aggregate/aggregatable";
export type {
  AggregateFormatContext,
  AggregateName,
  AggregateOperationId,
  AggregateOptions,
  AggregateOrderedValue,
  AggregateSpec,
  Aggregator,
  DeclaredAggregates,
} from "./aggregate/aggregate";
export type {
  AggregationCandidate,
  AggregationItem,
  AggregationModel,
  AggregationOrigin,
} from "./aggregate/aggregationModel";
export type { AgentApprovalPending, AgentProgress } from "./approval/types";
export type {
  AgentApprovalDecision,
  AgentApprovalOperation,
  AgentApprovalProposal,
} from "./approval/types";
export type {
  ColumnAiOptions,
  ColumnGroupShow,
  ColumnModel,
  ColumnModelEditor,
  ColumnModelFilter,
  ExtraFilters,
  FilterValue,
  RowCallback,
  SortableValue,
  SortDirection,
} from "./columnModel";
export type {
  ColumnLayoutContribution,
  ColumnLayoutState,
  PinLeads,
  PinnedCellStyle,
  PinningContribution,
  PinOffset,
  PinSide,
  UseColumnLayoutResult,
} from "./columns/columnLayoutModel";
export type {
  ColumnMenuAction,
  ColumnMenuActionContext,
  ColumnMenuChoice,
  ColumnMenuChoiceOption,
  ColumnMenuChromeProps,
  ColumnMenuItem,
  ColumnMenuLabels,
  ColumnMenuRow,
  ColumnMenuSlotProps,
  PinnedSide,
} from "./columns/columnMenuModel";
export type {
  ColumnResizeHandleProps,
  ResizeHandleEventLike,
  ResizeKeyEventLike,
  ResizePointerEventLike,
} from "./columns/columnResize";
export type {
  ColumnGroupDef,
  ColumnGroupRecord,
  ColumnInput,
  FlattenedColumns,
} from "./columns/columnTree";
export type { GroupedHeaderAlign } from "./columns/headerGroups";
export type {
  QueryExtensions,
  QuerySupport,
  TableQuery,
} from "./contracts/query";
export type { DisplayValue } from "./display";
export type {
  CustomCellEditorConflict,
  CustomCellEditorCtrl,
  CustomCellEditorRender,
} from "./editing/cellEditing";
export type {
  CreateTableEngineOptions,
  TableCallbackRefresh,
  TableEngine,
  TableEngineConfigPatch,
  TableEngineReader,
  TableOperation,
  TableRevisionAxis,
  TableRevisions,
  TableRowScope,
  TableSnapshot,
} from "./engine/createTableEngine";
export type { NeutralTable } from "./engine/neutralTable";
export {
  type DeferredExportWriter,
  type ExportWriterOption,
  isDeferredExportWriter,
} from "./export/deferredWriter";
export type {
  ExportProgressState,
  ExportStatus,
} from "./export/exportController";
export type {
  ExportPayload,
  ExportRowMeta,
  ExportRowRole,
  ExportTable,
  ExportWriteContext,
  ExportWriter,
} from "./export/exportWriter";
export type { ExportContext, ExportCsvOptions } from "./export/tableCsv";
export type {
  ExportAllControls,
  ExportAllQuery,
  ExportAllResult,
  ExportColumnScope,
  ExportInfo,
  ExportRequest,
  ExportRowScope,
  FetchAllExport,
} from "./export/tableCsv";
export type { ExportQuery } from "./export/tableCsv";
export {
  type CellSpanOptions,
  type ColumnMenuOptions,
  coreBatchEditing,
  coreBulkActions,
  coreCards,
  coreCellNavigation,
  coreCellSpan,
  coreCollapsibleColumnGroups,
  coreColumnGroups,
  coreColumnMenu,
  coreColumnSelectionCheckbox,
  coreCommandPalette,
  coreContextMenu,
  coreDensityChooser,
  coreDirtyIndicators,
  coreEditHistory,
  coreEditing,
  coreExportCsv,
  coreExtraRows,
  type CoreFeature,
  coreFeature,
  type CoreFeatureRegistrar,
  coreFilters,
  coreFilterTypes,
  coreFindInTable,
  coreFitColumns,
  coreFullscreen,
  coreGrouping,
  coreGroupingPanel,
  coreHeaderFilters,
  coreMultiSort,
  coreNestedTable,
  corePinnedSummaryRows,
  corePrint,
  coreResizableColumns,
  coreRowActions,
  coreRowAppearance,
  coreRowDetail,
  coreRowEditing,
  type CoreRowFeatureRegistrar,
  coreRowPinning,
  coreSavedViews,
  coreSearch,
  coreSelection,
  coreSelectionStats,
  coreSidePanel,
  coreStatusBar,
  coreTree,
  coreUndoRedoButtons,
  coreUrlState,
  type FilterPanelOptions,
  type HeaderFilterOptions,
  type PrintOptions,
  type RowDetailOptions,
  type SelectionFeatureOptions,
  type UrlStateOptions,
  type VirtualizeInput,
} from "./features/coreFeatures";
export type {
  ColumnMenuActionFactory,
  ContextMenuItemsFactory,
  FeatureHostState,
  FilterTypeExtend,
  SidePanelEntry,
} from "./features/currentHost";
export {
  type EditingContribution,
  type GroupingContribution,
  mergeGroupingContributions,
  projectGroupingContribution,
  REMAINING_FEATURE_OWNERSHIP,
  type RemainingFeatureDomain,
} from "./features/featureContribution";
export {
  columnLayoutFamilyList,
  type CoreColumnLayoutFamilyFactories,
  type CoreEditingFamilyFactories,
  type CoreFilteringFamilyFactories,
  editingFamilyList,
  type FeatureListEntry,
  filteringFamilyList,
  flattenFeatures,
} from "./features/featureFamilies";
export {
  type AcquireFeatureMount,
  composeMounts,
  createFeatureMounts,
  type FeatureMounts,
  type MountableFeature,
} from "./features/featureMounts";
export {
  applyTableFeatures,
  FEATURE_OWNED_OPTION_KEYS,
  type FeatureApplyInput,
  featureLabelsOf,
  type FeatureLocaleLabels,
  featureLocaleLabelsOf,
  type FeatureOwnedOptionKey,
  type FeaturePatch,
  getAppliedFeatures,
  type LocalizedFeature,
  mergeFeaturePatches,
  type NoCall,
  overlayFeatureOptions,
  type PatchFeature,
  rememberAppliedFeatures,
  resolveFeatureGrouping,
  resolveFeatureIds,
} from "./features/featurePatch";
export {
  missingFeature,
  type MissingFeatureUse,
} from "./features/missingFeature";
export {
  type CommandPaletteContribution,
  type ContextMenuContribution,
  type DensityContribution,
  type FindContribution,
  type FullscreenContribution,
  type PrintContribution,
  projectShellOperations,
  publishShellOverlay,
  SHELL_OPERATION_OWNERS,
  type ShellOperation,
  type ShellOperationInput,
  withShellOperations,
} from "./features/shellOperations";
export {
  type CoreStandardFeatureFactories,
  type CoreStandardFeatureOptions,
  standardFeatureList,
} from "./features/standardPreset";
export type { ChecklistValue } from "./filters/checklistValues";
export { collectChecklistValues } from "./filters/checklistValues";
export type { FacetCounts, FacetMap } from "./filters/facets";
export type { FilterRuntime } from "./filters/filterDefs";
export {
  type ChipLabelResolver,
  FILTER_TYPES,
  type FilterAiOptions,
  type FilterDef,
  type FilterOption,
  type FilterOptionsSource,
  type FilterType,
} from "./filters/filterDefs";
export type { FilterEngine, FilterRules } from "./filters/filterEngine";
export type {
  FilterFormSource,
  FilteringContribution,
  FiltersFormSlotProps,
} from "./filters/filterFormModel";
export {
  type FilterTypeRegistry,
  type FilterTypeSpec,
  filterWidgetFor,
  type FilterWidgetKind,
  type FilterWidgetOf,
  type FilterWidgetRenderProps,
} from "./filters/filterRegistry";
export {
  type FilterOperandPrimitive,
  type FilterOperandSnapshot,
  type FilterTreeSnapshot,
  filterTreeSnapshot,
  type FilterTreeSnapshotNode,
  sameFilterTree,
} from "./filters/filterTreeSnapshot";
export { HEADER_FILTER_SESSION_ATTR } from "./filters/headerFilterOverlay";
export type { CellRange } from "./focus/cellRange";
export type { GridCell } from "./focus/gridFocus";
export type { SelectionStats } from "./focus/selectionStats";
export type {
  GroupAggregateOverride,
  GroupAggregateOverrides,
} from "./grouping/groupAggregateOverrides";
export type {
  GroupingChipKeyboardProps,
  GroupingDragEventLike,
  GroupingDragProps,
  GroupingDragSource,
  GroupingDragState,
  GroupingDropProps,
  GroupingKeyEventLike,
  GroupingPanelInteractions,
  GroupingPanelState,
} from "./grouping/groupingPanelModel";
export {
  type GroupingPanelSource,
  groupingPanelState,
  type GroupingPanelStateInput,
} from "./grouping/groupingPanelState";
export type { GroupAggregateOps } from "./grouping/groupRowLayout";
export type {
  GroupAggregatesFn,
  GroupedFlatEntry,
  GroupNode,
  GroupPaging,
  GroupSort,
  RowGroupLevel,
  RowGroupRef,
} from "./grouping/groupRows";
export { ACTION_LABELS, type ActionStrings } from "./labelGroups/actionLabels";
export { aggregationNames } from "./labelGroups/aggregationNames";
export {
  ASSISTANT_LABELS,
  type AssistantStrings,
} from "./labelGroups/assistantLabels";
export { BASE_LABELS } from "./labelGroups/baseLabels";
export { COLUMN_MENU_LABELS } from "./labelGroups/columnMenuLabels";
export { EDITING_LABELS } from "./labelGroups/editingLabels";
export { EXPORT_LABELS } from "./labelGroups/exportLabels";
export { FILTER_LABELS, type FilterStrings } from "./labelGroups/filterLabels";
export { FIND_LABELS, type FindStrings } from "./labelGroups/findLabels";
export { GRID_LABELS } from "./labelGroups/gridLabels";
export { GROUPING_LABELS } from "./labelGroups/groupingLabels";
export { PIVOT_LABELS } from "./labelGroups/pivotLabels";
export { ROW_LABELS } from "./labelGroups/rowLabels";
export { SAVED_VIEW_LABELS } from "./labelGroups/savedViewLabels";
export {
  type FeatureStrings,
  type GroupKeys,
  resolveFeatureLabels,
  resolveTableLabels,
} from "./labelGroups/tableLabels";
export { VIEW_CONTROL_LABELS } from "./labelGroups/viewControlLabels";
export { VIEW_MODE_LABELS } from "./labelGroups/viewModeLabels";
export { VIRTUALIZE_LABELS } from "./labelGroups/virtualizeLabels";
export {
  absoluteColumnIndex,
  columnHeaderControllerFor,
  DESKTOP_ROW_WIRING_KEYS,
  desktopBodySlots,
  type DesktopBodySlotsInput,
  desktopEdgeBodyStyle,
  desktopEdgeHeadStyle,
  desktopFlatBodySlots,
  desktopHeadCellStyle,
  desktopHeaderLeaf,
  type DesktopHeaderLeafContext,
  desktopPinEdges,
  desktopRowDomProps,
  type DesktopRowPinPart,
  desktopRowWiring,
  type DesktopRowWiringArgs,
  type DesktopRowWiringContext,
  desktopRowWiringEqual,
  type DesktopRowWiringModel,
  type DesktopStickyPlan,
  desktopStickyPlan,
  desktopTableStyle,
  type LeafColumn,
  type LeafSortProps,
  type WiringReorder,
} from "./layout/desktopAssembly";
export {
  cellNavigationInput,
  exportPageOnly,
  finishShellBody,
  finishShellLive,
  gridRowCount,
  liveColumnLayout,
  livePinning,
  type OverlayChrome,
  overlayChromeExtras,
  type PipelineShell,
  printToolbarProps,
  readableRowLabel,
  renderedRowsOf,
  type RuntimeActions,
  type RuntimeChannels,
  type RuntimeChromeInput,
  type RuntimeColumn,
  type ShellBodyInput,
  TableRuntimePublisher,
  tableRuntimeView,
  type UndoRedoToolbarProps,
  undoRedoToolbarProps,
  viewControlsToolbarProps,
} from "./layout/shellPipeline";
export {
  announcedSortLevels,
  applyFeatureNoticesAttribute,
  cardPositionAttributes,
  cardSetSize,
  type ChromeBodyRegion,
  chromeBodyRegion,
  chromeEmptyUnderHeader,
  chromeEmptyVariant,
  chromeFeatureNotices,
  type ChromeFeatureNoticesInput,
  chromeIsRefreshing,
  chromeShowFooter,
  clearChromeFilters,
  clearSearchAndFilters,
  featureNoticesAttribute,
  FilterTriggerToggleState,
  rowReorderEnablement,
  scrollResetKeys,
  selectionObserverIds,
  sortedColumnName,
  tableTopScrollDelta,
} from "./layout/tableChromeState";
export type { PivotField, PivotZone } from "./pivot/pivotConfigModel";
export type { PivotConfig } from "./pivot/pivotModel";
export type { PivotMeasure } from "./pivot/pivotModel";
export type { CellSpanAppearance } from "./rows/cellSpan";
export type { ExtraEntry, ExtraRow, ExtraRowKind } from "./rows/extraRows";
export type { IncrementalViewConfig } from "./rows/incremental";
export type {
  RowPinLookup,
  RowPinningContribution,
  RowPinSide,
} from "./rows/rowPinModel";
export type { RowPinState } from "./rows/rowPinModel";
export type { RowReorderLabels } from "./rows/rowReorderEngine";
export {
  createRowReorderController,
  isRowMovePending,
  ROW_DND_MIME,
  type RowDragEvent,
  type RowKeyEvent,
  type RowReorderActions,
  type RowReorderController,
  rowReorderRowAttributes,
  type RowReorderSlot,
  type RowReorderSnapshot,
} from "./rows/rowReorderEngine";
export type { RowReorderDigest } from "./rows/rowReorderModel";
export type { RowHeight, RowStyle } from "./rows/rowStyle";
export type { SortLevel } from "./sort/compare";
export type {
  ExportScopeCapability,
  GroupingCapability,
  TableSourceCapabilities,
  TotalCountCapability,
} from "./source/capabilities";
export type { TableQueryListener } from "./source/dataTier";
export {
  frontendRowModelOf,
  withFrontendRowModel,
} from "./source/frontendRowModel";
export type { FrontendEngineFactory } from "./source/frontendSource";
export {
  createLazyServerSource,
  type LazyServerSource,
  type ServerEnginePhase,
  type ServerTierFrame,
} from "./source/lazyServerSource";
export type {
  QueryAggregate,
  QueryCondition,
  QueryContribution,
  QueryFilterGroup,
} from "./source/queryContract";
export type { QueryGroupRow } from "./source/queryGroups";
export { commitSearchOnBlur } from "./source/searchInputFlush";
export type {
  ServerSource,
  ServerSourceConfig,
  ServerSourceFrame,
  ServerSourceViewState,
} from "./source/serverSource";
export {
  type CachedSnapshot,
  cachedSnapshot,
  sourceViewKey,
  type SourceViewKeyInput,
} from "./source/sourceRefresh";
export type { TableSource } from "./source/TableSource";
export type { FeatureNotice, FeatureNoticeKind } from "./state/featureNotices";
export type { FeatureNoticeAppearance } from "./state/featureNotices";
export type {
  CollectFeatureNoticesInput,
  FeatureNoticeLabels,
} from "./state/featureNotices";
export { offersAllMatching } from "./state/tableStores";
export {
  cellHighlightKind,
  cellHighlightStyle,
  CURRENT_MATCH_CELL_STYLE,
  groupIndentStyle,
  type GroupRowKind,
  groupRowParts,
  isCurrentMatchCell,
  isMatchedCell,
  isSelectedCell,
  logicalAlign,
  MATCHED_CELL_STYLE,
  type MergedCellStyle,
  mergedCellStyle,
  pinnedDataCellStyle,
  pinnedEdgeCellStyle,
  resolveMobileLabel,
  SELECTED_CELL_OUTLINE,
  shallowEqualByKeys,
  SHARED_DESKTOP_ROW_KEYS,
  sortArrow,
} from "./style/cellDisplay";
export type { CssProperties } from "./style/cssProperties";
export {
  ASSISTANT_ACTIONS_ICON,
  ASSISTANT_AVATAR_ICON,
  ASSISTANT_CLOSE_ICON,
  ASSISTANT_EXAMPLES_ICON,
  ASSISTANT_KIND_HUES,
  ASSISTANT_KIND_PATHS,
  ASSISTANT_SEND_ICON,
  ASSISTANT_SETTINGS_ICON,
  ASSISTANT_STOP_ICON,
  ASSISTANT_UNDO_ICON,
  assistantKindIcon,
  assistantMicIcon,
  assistantReceiptIcon,
  expandChevronIcon,
  eyeIcon,
  FILTERS_ICON,
  GRIP_ICON,
  type IconDescriptor,
  type IconShape,
  PERSON_AVATAR_ICON,
  PIN_ICON,
  SEARCH_ICON,
} from "./style/icons";
export { MOUNT_STAGGER, OVERLAY_MOTION } from "./style/motion";
export type { TableStateMutators } from "./tableStateMutators";
export type { TreeEntry, TreeShape } from "./tree/treeRows";
export type {
  ActionAiOptions,
  ActionApprovalPolicy,
  ActionConfirm,
  ApprovalPresentation,
  BulkAction,
  BulkActionContext,
  ColumnHeaderController,
  ColumnMetadata,
  Direction,
  ResolvedPaginationMode,
  RowAction,
  TableLabels,
} from "./types";
export type { SavedView } from "./url/savedViewsController";
export type { SavedViewVisibility } from "./url/savedViewsController";
export {
  asSizeEstimator,
  bodyCanLoadMore,
  type BodyChrome,
  bodySentinelCount,
  type BodyWindowKind,
  bodyWindowKind,
  type ChromeRenderModel,
  chromeRenderModel,
  type ChromeRenderModelInput,
  columnScrollTarget,
  type ColumnViewport,
  type ColumnWindowPlan,
  columnWindowPlan,
  coreVirtualize,
  documentOffsetTop,
  EndReachedLatch,
  entryKeys,
  estimateBodyItemSize,
  fetchNextBodyPage,
  hasLoadedChildren,
  isBodyEligible,
  keyedWindow,
  materializeWindowRows,
  measureRowDetailAsPair,
  measureWindowScrollMargin,
  type MeasuringVirtualizer,
  pendingListSize,
  pinnedScrollRows,
  readColumnViewport,
  resolveBodyVirtualization,
  RowPairMeasureController,
  rowScrollTarget,
  rowWindow,
  shownItemSize,
  SummaryCellsCache,
  trimItemSizes,
  virtualItemMeta,
  type VirtualizeFeature,
  virtualizeIgnoredOnPage,
  virtualListElement,
  watchBoxEnd,
  type WindowableBody,
  type WindowedColumn,
  type WindowVirtualizer,
  withSourceIndices,
} from "./virtual/bodyWindow";
export {
  drawnItemSize,
  FIRST_WINDOW_VIEWPORT_PX,
  firstWindow,
} from "./virtual/firstWindow";
export { observeTablePrint } from "./virtual/nativePrint";
export type {
  KeyedVirtualization,
  TableVirtualization,
  VirtualItemMeta,
  VirtualTableRow,
} from "./virtual/virtualTableModel";
export {
  explicitWindowChoice,
  WINDOW_ROW_THRESHOLDS,
  type WindowBinding,
  windowByDefault,
  type WindowDefaultInput,
  type WindowFeatureChoice,
  type WindowLayout,
  type WindowThresholds,
} from "./virtual/windowDefault";
export type { ColumnSpacerSide } from "./virtual/windowMath";

// Building blocks every binding shares: column defaults and the data-change
// test its table engine runs on each render.
export {
  cellsDrawnOutside,
  columnValue,
  showsNothing,
  storedValue,
} from "./columns/columnValue";
export {
  cellPaintText,
  columnPathText,
  numberCellText,
  type ResolvableColumn,
  resolveColumnDefaults,
  resolveColumnHeaders,
} from "./columns/resolveColumns";
export { isRecord } from "./utils/isRecord";
export { retainItems, sameItems } from "./utils/sameItems";
export { toggledItem } from "./utils/toggledItem";

// One contract per feature: the options, store slices, actions, labels and
// URL params it adds, and the types a table's feature list composes.
export {
  type ActionPayload,
  type DefinedFeature,
  defineFeature,
  type FeatureActionMap,
  type FeatureActions,
  type FeatureActionsOf,
  type FeatureContract,
  type FeatureSliceMap,
  type FeatureSlices,
  type FeatureSlicesOf,
  featureState,
  type IntersectionOf,
  isDefinedFeature,
  type NoFeatureState,
} from "./features/defineFeature";

// One store per table: typed slices, named actions and selector readers.
// The view state, the selection and every controllable piece of row state
// are slices of it.
export {
  type ControllableControl,
  controllableSlice,
  type ControllableStore,
  type ControllableStoreOptions,
} from "./state/controllableStore";
export {
  clearSelection,
  replaceSelection,
  rowSelectedReader,
  SELECTED_IDS,
  toggleRowSelected,
  toggleRowsSelected,
} from "./state/selectionState";
export {
  type ActionDefinition,
  createTableStore,
  defineAction,
  defineSlice,
  selectFrom,
  type SliceCell,
  type SliceKey,
  type SliceRead,
  type StoreReader,
  type StoreWriter,
  type TableAction,
  type TableStore,
} from "./state/tableStore";

// Shared state shapes the bindings return from their hooks.
export type { BulkBarState } from "./actions/actionsBindingState";
export type { UseColumnLayoutStorageStateResult } from "./columns/columnsBindingState";
export type { ExportHandlerState } from "./export/exportBindingState";
export type {
  ChecklistFilterState,
  ChecklistWindowState,
} from "./filters/filtersBindingState";
export type { GridFocusState } from "./focus/focusBindingState";
export type {
  GroupCollapseState,
  GroupPagingState,
} from "./grouping/groupingBindingState";
export {
  DENSITY_STATE,
  type DensityFeatureState,
  type ResolvedDensity,
} from "./layout/densityContract";
export type { FullscreenState } from "./layout/layoutBindingState";
export type { UsePivotUrlStateResult } from "./pivot/pivotBindingState";
export { rowMoveMenuProps, type RowMoveMenuSource } from "./rows/rowMoveMenu";
export { ROW_REORDER, type RowReorderState } from "./rows/rowReorderContract";
export type {
  ChangedCellFlashState,
  DetailContribution,
  HighlightState,
  RowExpansionState,
  RowMutationsState,
  RowPinningState,
} from "./rows/rowsBindingState";
export type {
  SelectionContribution,
  SelectionState,
} from "./selection/selectionBindingState";
export { selectionResetKey } from "./selection/selectionBindingState";
export type { HeaderSelectionState } from "./selection/selectionState";
export type {
  SearchInputState,
  UseTableDataResult,
} from "./source/sourceBindingState";
export type { RowPatchStreamState } from "./stream/streamBindingState";
export type {
  LazyChildrenState,
  TreeContribution,
  TreeExpansionState,
} from "./tree/treeBindingState";
export type {
  UseColumnLayoutUrlStateResult,
  UseDensityUrlStateResult,
  UseGroupCollapseUrlStateResult,
  UseRowPinningUrlStateResult,
  UseSavedViewsResult,
  UseTableUrlStateResult,
} from "./url/urlBindingState";
// Types the shared state shapes above hand back.
export {
  createMenuNavigation,
  type MenuNavigationAction,
  type MenuNavigationController,
  type MenuNavigationItem,
  type MenuNavigationKey,
} from "./actions/menuNavigation";
export type { EditableColumnLike } from "./editing/cellEditing";
export { openEditorFromCell } from "./editing/cellGesture";
export { warnEditableWithoutWriter } from "./editing/editableWithoutWriter";
export type {
  EditCommitSnapshot,
  EditCommitValidationFailure,
  EditCommitValidationOptions,
} from "./editing/editCommitLifecycle";
export type { BatchRowEdit, RowValidator } from "./editing/editContracts";
export type { CellEditHandler, EditHistoryInput } from "./editing/editHistory";
export { preserveEditorFocusOnLayoutChange } from "./editing/layoutFocus";
export type { ChecklistWindow } from "./filters/checklistModel";
export {
  type KitEnvironment,
  withKitEnvironment,
} from "./layout/kitEnvironment";
export { notifyLayoutChange } from "./layout/layoutChange";
export type { HighlightedCell } from "./rows/highlightStore";
export type { RowPatchEvent, RowPatchLog } from "./rows/patch";
export type {
  RowDropPosition,
  RowMoveMenuModel,
  RowMoveRequest,
  RowMoveTarget,
  RowTreeParentRef,
} from "./rows/rowMove";
export type { RowPatchStreamStatus } from "./stream/status";
export type { TableDensity } from "./url/viewStateSlices";

/* ── Machinery the bindings call ── */
export { controlName, editFieldName } from "./a11y/controlName";
export {
  focusAfterRemoval,
  type FocusAfterRemovalInput,
} from "./a11y/focusAfterRemoval";
export { holdFocusThroughMove } from "./a11y/holdFocusThroughMove";
export { holdOpeningFocus } from "./a11y/holdOpeningFocus";
export { keepPagerFocus } from "./a11y/pagerFocus";
export type {
  TableStatusAnnouncementOptions,
  TableStatusSignature,
} from "./a11y/statusAnnouncement";
export { resolveTableStatus } from "./a11y/statusAnnouncement";
export type {
  BulkActionRunnerController,
  BulkActionRunnerSnapshot,
  BulkBarModel,
  BulkBarSelection,
} from "./actions/bulkActionRunner";
export {
  bulkActionErrorMessage,
  bulkBarModel,
  createBulkActionRunner,
} from "./actions/bulkActionRunner";
export type {
  CommandListController,
  CommandListKeyAction,
  CommandListSnapshot,
  CommandListView,
} from "./actions/commandListModel";
export {
  commandListKeyAction,
  commandListView,
  createCommandList,
  nextCommandIndex,
  runCommand,
  tabTrapTarget,
} from "./actions/commandListModel";
export type {
  CommandPaletteCommandsOptions,
  CommandPaletteController,
  CommandPaletteControllerOptions,
  CommandPaletteSnapshot,
} from "./actions/commandPaletteController";
export {
  commandPaletteCommands,
  createCommandPaletteController,
  isCommandPaletteArmed,
  OPEN_PALETTE_COMMAND,
} from "./actions/commandPaletteController";
export { defaultConfirm, resolveDisabledReason } from "./actions/confirm";
export type {
  ContextMenuOpenController,
  ContextMenuOpenControllerOptions,
  ContextMenuOpenSnapshot,
} from "./actions/contextMenuOpenController";
export {
  composeContextMenuExtra,
  createContextMenuOpenController,
  isContextMenuArmed,
  isContextMenuKey,
} from "./actions/contextMenuOpenController";
export { ROW_ID_ATTRIBUTE } from "./actions/contextMenuRegion";
export type { ParsedChord, ShortcutKeyEvent } from "./actions/shortcuts";
export {
  chordHasCommandModifier,
  chordMatches,
  createShortcutHandler,
  isTextEntryTarget,
  listenForShortcuts,
  parseChord,
} from "./actions/shortcuts";
export { eventOrigin } from "./actions/tableClaims";
export {
  allowsOperation,
  allowsReaderOperation,
  offerableOperations,
} from "./aggregate/aggregatable";
export {
  AGGREGATE_NAMES,
  CUSTOM_AGGREGATE,
  toAggregateInstant,
  toAggregateOrdered,
  withDeclaredAggregates,
} from "./aggregate/aggregate";
export {
  addAggregation,
  BUILTIN_AGGREGATE_LABELS,
  columnAggregationSignature,
  declaredByDeveloper,
  effectiveAggregateOps,
  initialOperation,
  readerControlAllowed,
  reconcileAggregations,
  removeAggregation,
} from "./aggregate/aggregationModel";
export { APPROVAL_PREVIEW_LIMIT } from "./approval/approvalReview";
export type { ColumnKeyAnnouncer } from "./columns/columnAnnouncement";
export { columnHeaderLabel } from "./columns/columnHeader";
export { warnDuplicateColumnKeys } from "./columns/columnKeys";
export type {
  ColumnLayoutController,
  ColumnLayoutControllerOptions,
} from "./columns/columnLayoutController";
export {
  COLUMN_LAYOUT_STORE_OPTIONS,
  columnLayoutVisibleColumns,
  columnPinInsets,
  createColumnLayoutController,
  fittedPinOffset,
} from "./columns/columnLayoutController";
export {
  applyColumnOrder,
  EMPTY_COLUMN_LAYOUT,
} from "./columns/columnLayoutModel";
export {
  columnMenuRows,
  nextPinSide,
  pinActionLabel,
} from "./columns/columnMenuModel";
export { applyColumnNames, declaredColumnName } from "./columns/columnNames";
export type {
  ColumnRenameEditor,
  ColumnRenameEditorOptions,
  ColumnRenameEditorSnapshot,
  ColumnRenameSubmit,
} from "./columns/columnRenameEditor";
export { createColumnRenameEditor } from "./columns/columnRenameEditor";
export type {
  ColumnDataTransfer,
  ColumnDragController,
  ColumnDragEvent,
  ColumnDragSnapshot,
  ColumnDragSource,
  ColumnDragTarget,
  ColumnReorderKeyEvent,
} from "./columns/columnReorderModel";
export {
  acceptColumnDrag,
  COLUMN_DND_MIME,
  columnDragAllowed,
  columnDragRowAttrs,
  columnReorderKeyDown,
  columnReorderKeyStep,
  createColumnDragController,
  dropColumn,
  startColumnDrag,
} from "./columns/columnReorderModel";
export { columnResizeHandleProps } from "./columns/columnResize";
export type { ColumnSizingOptions } from "./columns/columnSizing";
export {
  columnFlexShares,
  columnSizeStyle,
  fittedTableStyle,
} from "./columns/columnSizing";
export type { WidthColumn } from "./columns/columnWidths";
export {
  FALLBACK_PIN_WIDTH,
  parsePxWidth,
  pinnedColumnWidth,
  resolveColumnWidth,
  tableMinWidth,
} from "./columns/columnWidths";
export { declaredColumnLayout } from "./columns/declaredColumnLayout";
export { localizedColumnPath } from "./columns/resolveColumns";
export type {
  ResponsiveColumns,
  ResponsiveFit,
} from "./columns/responsiveColumns";
export { responsiveColumns } from "./columns/responsiveColumns";
export type {
  SparklineBar,
  SparklineKind,
  SparklinePoint,
} from "./columns/sparklineGeometry";
export {
  SPARKLINE_DEFAULT_HEIGHT,
  SPARKLINE_DEFAULT_WIDTH,
  sparklineAreaPath,
  sparklineBars,
  sparklineLinePath,
  sparklinePoints,
  sparklineSortValue,
} from "./columns/sparklineGeometry";
export { warnUnappliedColumnLayout } from "./columns/unappliedColumnLayout";
export { MAX_COLUMN_WIDTH, MIN_COLUMN_WIDTH } from "./columns/widthBounds";
export {
  DEFAULT_CARD_SIZE_PX,
  DEFAULT_ROW_SIZE_PX,
  MOBILE_BREAKPOINT_PX,
  SEARCH_DEBOUNCE_MS,
  VIRTUAL_OVERSCAN,
} from "./constants";
export { batchEditingView } from "./editing/batchEditing";
export {
  booleanDraft,
  isBooleanEditor,
  isCustomEditor,
  isDraftChecked,
  isMultiSelectEditor,
  isSelectEditor,
  MULTI_SEPARATOR,
  parseColumnDraft,
  readEditableCellValue,
  readMultiDraft,
  stepEditableCell,
} from "./editing/cellEditing";
export {
  createDeferredEditConflictStore,
  loadEditConflictStore,
} from "./editing/deferredEditConflict";
export type { DirtyCellSnapshot, DirtyCellStore } from "./editing/dirtyCells";
export {
  createDirtyCellStore,
  dirtyCellKey,
  dirtyCellView,
  dirtyMarkerView,
} from "./editing/dirtyCells";
export { trackDirtyCell } from "./editing/dirtySave";
export {
  beginCellEdit,
  cellEditingView,
  cellSaveView,
  editValidationView,
  focusEditorOnMount,
  stopCellEditKeyboard,
} from "./editing/editableCell";
export type { EditConflictStore } from "./editing/editConflictView";
export {
  contestedCellKey,
  contestedRowSignature,
  editConflictView,
  isCellInConflict,
  resolveConflictChoice,
} from "./editing/editConflictView";
export type { EditHistoryStack } from "./editing/editHistory";
export {
  cellsOfBatch,
  createEditHistoryStack,
  DEFAULT_EDIT_HISTORY_DEPTH,
  editHistoryEntry,
  editHistoryView,
  recordingCellEdit,
  resolveEditHistory,
} from "./editing/editHistory";
export type {
  BatchEditBarModel,
  EditableCellPresentation,
  EditingArming,
  EditingArmingProps,
  RowEditActionsLayout,
} from "./editing/editingGate";
export {
  batchEditBarModel,
  batchEditErrorId,
  batchEditorControl,
  cellConflictAsk,
  controllerConflictAsk,
  customEditorConflict,
  editableCellErrorId,
  editableCellPresentation,
  editorBusyProps,
  editorKeyRestoresFocus,
  handleRowEditorKey,
  isEditActivateKey,
  isFirstEditableColumn,
  resolveEditableCellDisplay,
  resolveEditingArming,
  rowEditActionsLayout,
  rowEditErrorId,
  rowEditorControl,
  rowEditSaveBlocked,
  stopEditKeys,
} from "./editing/editingGate";
export type { CellSaveSnapshot, CellSaveStore } from "./editing/editSession";
export {
  cellSaveFailure,
  cellSaveKey,
  cellSaveSignature,
  cellSaveStatus,
  createCellSaveStore,
  defaultSaveErrorMessage,
  isCellEditActive,
  observeEdit,
} from "./editing/editSession";
export type {
  EditValidationSnapshot,
  EditValidationStore,
} from "./editing/editValidation";
export {
  createEditValidationStore,
  rowHasValidationError,
  validationErrorFor,
  validationKey,
  validationSignature,
} from "./editing/editValidation";
export { rowEditingView, rowEditSignature } from "./editing/rowEditing";
export { cellSortValue, resolveColumnPath } from "./engine/cellValue";
export { engineSearchText } from "./engine/searchText";
export type {
  ExportController,
  ExportControllerOptions,
  ExportRunHandler,
  ExportSnapshot,
} from "./export/exportController";
export {
  createExportController,
  resolveExportAnnouncement,
  resolveExportDisabledReason,
  resolveExportProgressState,
} from "./export/exportController";
export { exportButtonLabel } from "./export/exportLabel";
export type { ExportProgressView } from "./export/exportProgressView";
export {
  exportProgressHeading,
  exportProgressView,
  focusExportTrigger,
} from "./export/exportProgressView";
export {
  exportViewFromChrome,
  filterExportView,
  summaryExportValues,
  viewFromTreeEntries,
} from "./export/exportView";
export { columnLetter, safeSheetName } from "./export/sheetText";
export {
  appendByKey,
  applyFilterExtends,
  currentFeatureHost,
  runWithFeatureHost,
} from "./features/currentHost";
export type { ActiveFilterChipsOptions } from "./filters/activeFilterChips";
export {
  activeFilterChips,
  chipValuesOf,
  mergeFilterChips,
  resolveActiveFilterCount,
} from "./filters/activeFilterChips";
export type {
  ChecklistActions,
  ChecklistItems,
} from "./filters/checklistModel";
export {
  CHECKLIST_ITEM_WIDTH,
  CHECKLIST_OPTION_GAP,
  checklistActions,
  checklistColumnsAcross,
  checklistItems,
  checklistSlice,
  checklistWindow,
  nextChecklistViewport,
  searchChecklistItems,
} from "./filters/checklistModel";
export { showSimpleFilterFields } from "./filters/filterChrome";
export {
  clearedFilterExtras,
  coerceBooleanValue,
  drawnFilterDefs,
  filterPredicate,
  materializeAutoOptions,
} from "./filters/filterDefs";
export {
  booleanFilterSpecs,
  checklistFilterSpecs,
  multiSelectFilterSpecs,
  rangeFilterSpecs,
  selectFilterSpecs,
  textFilterSpecs,
} from "./filters/filterDefs";
export {
  createFilterEngine,
  createFilterRules,
  FILTER_ENGINE_IMPL,
  FILTER_RULES,
  filterEngineForDeclared,
  filterEngineForWidgets,
  filterRulesForDeclared,
} from "./filters/filterEngine";
export type { RelativeTokenEditor } from "./filters/filterFieldChoices";
export {
  filterOpOptions,
  relativeTokenEditor,
} from "./filters/filterFieldChoices";
export { withFilterType } from "./filters/filterRegistry";
export { filterTreeConditionChips } from "./filters/filterTreeChips";
export {
  isFilterTreeConditionSet,
  settledFilterTree,
} from "./filters/filterTreeCodec";
export type {
  FilterTreeConditionModel,
  FilterTreeEditorActions,
  FilterTreeValueEditor,
} from "./filters/filterTreeEditor";
export {
  filterTreeCombinatorOptions,
  filterTreeConditionModel,
  filterTreeEditorActions,
  filterTreeOpLabel,
  filterTreeValueEditor,
  newFilterTreeCondition,
} from "./filters/filterTreeEditor";
export type { FilterTreeNode } from "./filters/filterTreeMutations";
export {
  addFilterTreeCondition,
  addFilterTreeGroup,
  emptyFilterTree,
  removeFilterTreeNode,
  replaceFilterTreeNode,
  setFilterTreeCombinator,
  walkFilterTreeConditions,
} from "./filters/filterTreeMutations";
export {
  booleanFilterWidget,
  initialRangeFilterOp,
  initialTextFilterOp,
  rangeFilterWidget,
  textFilterWidget,
} from "./filters/filterWidgets";
export type {
  HeaderFilterCellKind,
  HeaderFilterMultiModel,
  HeaderFilterOption,
  HeaderFilterRangeModel,
  HeaderFilterSelectModel,
} from "./filters/headerFilterCells";
export {
  hasActiveHeaderFilter,
  headerFilterBooleanOptions,
  headerFilterCellKind,
  headerFilterLabel,
  headerFilterMultiModel,
  headerFilterRangeModel,
  headerFilterSelectModel,
} from "./filters/headerFilterCells";
export type {
  HeaderFilterOverlayController,
  HeaderFilterOverlayOptions,
  HeaderFilterOverlaySnapshot,
} from "./filters/headerFilterOverlay";
export {
  createHeaderFilterOverlay,
  headerFilterInsideSelector,
  isHeaderFilterOpen,
  watchOverlayDismiss,
} from "./filters/headerFilterOverlay";
export type { FilterTypeOps } from "./filters/operators";
export { FILTER_TYPE_OPS } from "./filters/operators";
export { readRangeWidget, writeRangeWidget } from "./filters/rangeWidget";
export {
  createTableFilters,
  type TableFilters,
  treeFilter,
} from "./filters/tableFilters";
export type {
  ChordKeyEvent,
  FindBarKeyEvent,
  FindBarKeyTarget,
  FindShortcutScope,
  FindShortcutScopeOptions,
} from "./find/findBar";
export {
  createFindShortcutScope,
  defaultFindMatchCount,
  FIND_CURRENT_MATCH_SELECTOR,
  findMatchCountText,
  findMatchRow,
  handleFindBarKey,
  isFindShortcut,
  listenForFindShortcut,
  scrollCurrentMatchIntoView,
} from "./find/findBar";
export type {
  FindController,
  FindControllerOptions,
  FindSnapshot,
} from "./find/findController";
export {
  clampMatchIndex,
  createFindController,
  readFindQuery,
} from "./find/findController";
export {
  createFindFocus,
  type FindFocusGrid,
  type FindFocusState,
} from "./find/findFocus";
export {
  createFindMatcher,
  type FindMatchesOptions,
  matchKey,
} from "./find/findMatches";
export { batchEditHandler } from "./focus/cellEdits";
export {
  cellNavigationChannels,
  cellRangeKey,
  reportedCellRange,
} from "./focus/cellNavigationRuntime";
export {
  copyContextMenuSelection,
  copyContextMenuTargetCell,
  withContextMenuCellCopy,
} from "./focus/contextMenuCopy";
export type {
  GridCellAttributes,
  GridCellAttributesInput,
  GridContainerAttributes,
} from "./focus/gridAria";
export {
  gridCellAttributes,
  gridColumnHeaderAttributes,
  gridContainerAttributes,
  gridRowAttributes,
  gridRowFocusSignature,
} from "./focus/gridAria";
export { gridFillHandleCell } from "./focus/gridFill";
export { createGridFocusController } from "./focus/gridFocusController";
export type {
  GridFocusController,
  GridFocusSnapshot,
  GridHeaderClick,
  GridKeyEvent,
  PointerReleaseTarget,
} from "./focus/gridNavigation";
export { createGridNavigation } from "./focus/gridNavigation";
export { isGridColumnSelected } from "./focus/gridRange";
export {
  type ItemNavigationLayout,
  lineCount,
  lineItems,
  lineOfIndex,
  measureItemsPerLine,
  moveItemFocus,
  tabStopItem,
} from "./focus/itemNavigation";
export { itemsPerLineByWidth } from "./focus/itemsPerLine";
export { cellFillHandler, cellPasteHandler } from "./focus/pasteRange";
export type { StatusBarItemsInput } from "./focus/statusBar";
export { selectionStatParts, statusBarItems } from "./focus/statusBar";
export { formulaSlice } from "./formula/formulaUrlSlice";
export { queryAggregateOps } from "./grouping/groupAggregateOverrides";
export { groupCollapseActions } from "./grouping/groupCollapse";
export type {
  GroupingDropHandlers,
  GroupingDropPlan,
} from "./grouping/groupingPanelChromeModel";
export {
  aggregationRemovalFocusSelectors,
  deferGroupingDropToInner,
  focusAfterAggregationRemoval,
  groupingAggregationOptions,
  groupingAvailableColumns,
  groupingColumnName,
  groupingDropPlan,
  groupingOperationLabel,
  INERT_GROUPING_DROP_HANDLERS,
} from "./grouping/groupingPanelChromeModel";
export {
  GROUPING_COLUMN_DND_MIME,
  groupingDragKey,
  hasGroupingColumnDrag,
  moveGroupingKey,
  moveGroupingKeyBy,
  removeGroupingKey,
} from "./grouping/groupingPanelModel";
export {
  groupFunctionsAnew,
  groupingCollapseCommands,
  groupingShowMoreAction,
  projectedGroupingSource,
  rememberedGroupTotals,
} from "./grouping/groupingProjection";
export type {
  GroupedRowModelOptions,
  GroupingAggregatesOptions,
  GroupShowMoreRequest,
} from "./grouping/groupingRuntime";
export {
  groupedRowModel,
  groupedViewSource,
  groupingAggregates,
  groupingAggregationSource,
  groupShowMoreRequest,
} from "./grouping/groupingRuntime";
export type {
  GroupedEntriesForStrategyOptions,
  GroupingComputationKind,
} from "./grouping/groupingStrategy";
export {
  groupedEntriesForStrategy,
  groupingComputationKind,
} from "./grouping/groupingStrategy";
export { formatGroupBy, parseGroupBy } from "./grouping/groupKeys";
export type { GroupPagingController } from "./grouping/groupPaging";
export {
  advanceGroupPaging,
  createGroupPagingController,
} from "./grouping/groupPaging";
export { groupAggregateNode, groupLeafCount } from "./grouping/groupRowLayout";
export { applyGroupLeafSelection } from "./grouping/groupSelection";
export { defaultLabels } from "./labels";
export {
  CARD_CELL_STYLE,
  CARD_COLUMN_STYLE,
  CARD_GRID_COLUMNS,
  CARD_GRID_STYLE,
  CARD_LINE_ATTRIBUTE,
  CARD_MIN_WIDTH_REM,
  cardListStyle,
  FULL_LINE_STYLE,
  LINE_START_STYLE,
} from "./layout/cardGrid";
export {
  DEFAULT_DENSITY,
  requestDensityChange,
  resolveDensity,
} from "./layout/density";
export { resolveAssembly, rowFlashSignature } from "./layout/leanAssembly";
export type {
  SidePanelKeyEvent,
  SidePanelModel,
  SidePanelModelPanel,
  SidePanelTabModel,
} from "./layout/sidePanelModel";
export {
  DEFAULT_SIDE_PANEL_ID_PREFIX,
  handleSidePanelBodyKey,
  handleSidePanelTabKey,
  sidePanelModel,
  sidePanelTabId,
  sidePanelTabIndex,
} from "./layout/sidePanelModel";
export type { StickyToolbarStyle } from "./layout/stickyToolbar";
export {
  measuredToolbarHeight,
  resolveStickyToolbar,
  stickyHeaderOffset,
  stickyToolbarStyle,
} from "./layout/stickyToolbar";
export { isRtlElement } from "./layout/writingDirection";
export {
  type FilterControl,
  filterControlOf,
  type FilterRangeControl,
  type PaginationControl,
  paginationControlOf,
  type SearchControl,
  searchControlOf,
  type SortControl,
  sortControlOf,
  type ViewsControl,
  viewsControlOf,
} from "./link/controls";
export {
  createTableLink,
  type TableLink,
  type TableLinkHandle,
} from "./link/tableLink";
export type { ClickedOpener } from "./overlays/clickedOpener";
export { watchClickedOpener } from "./overlays/clickedOpener";
export { isElementShowing, shouldEscapeClose } from "./overlays/escapeClose";
export type { PlaceFloatingMenu } from "./overlays/floatingMenu";
export {
  FLOATING_MENU_STYLE,
  floatMenu,
  placeMenuAtPoint,
} from "./overlays/floatingMenu";
export { placeBeside, type PlaceBesideOptions } from "./overlays/placeBeside";
export { isFromOtherPopup, isFromPopup } from "./overlays/popupEvent";
export { focusWasDropped, restoreFocusSoon } from "./overlays/restoreFocus";
export {
  computePagination,
  paginationItems,
} from "./pagination/paginationMath";
export { PIVOT_ZONES } from "./pivot/pivotConfigModel";
export { followPivotField } from "./pivot/pivotFieldFocus";
export { PIVOT_GRAND_TOTAL_KEY } from "./pivot/pivotKeys";
export type { PivotZoneEntry, PivotZoneModel } from "./pivot/pivotPanelModel";
export {
  PIVOT_AGGREGATIONS,
  pivotMeasureAggName,
  pivotPanelZones,
  pivotZoneLabel,
} from "./pivot/pivotPanelModel";
export type {
  PivotLeafColumn,
  PivotLeafColumnLayout,
  PivotTableLayout,
} from "./pivot/pivotTableLayout";
export {
  PIVOT_ROW_INDENT,
  pivotLeafGroup,
  pivotRowIndentStyle,
  pivotTableLayout,
} from "./pivot/pivotTableLayout";
export type { PivotTableParts } from "./pivot/pivotTableParts";
export { pivotTableParts } from "./pivot/pivotTableParts";
export { pivotSlice } from "./pivot/pivotUrlSlice";
export { type BodyRowEntry, preparedBodyEntries } from "./rows/bodyRowEntries";
export { cellFlashAttr } from "./rows/cellFlashPaint";
export {
  buildBodyCells,
  coveredAddressSet,
  spanningArmed,
} from "./rows/cellSpan";
export type { ChangedCellFlashStore } from "./rows/changedCellFlash";
export {
  CHANGED_CELL_FLASH_MS,
  changedRowFields,
  createChangedCellFlashStore,
  patchTouchedKeys,
} from "./rows/changedCellFlash";
export { extraRowsArmed } from "./rows/extraRows";
export type {
  HighlightSnapshot,
  HighlightStore,
  HighlightStoreOptions,
} from "./rows/highlightStore";
export {
  createHighlightStore,
  HIGHLIGHT_FADE_MS,
  HIGHLIGHT_STEADY_MS,
  highlightCellKey,
  highlightDuration,
} from "./rows/highlightStore";
export {
  attachIncrementalView,
  configureIncrementalView,
  incrementalSearchText,
  incrementalViewConfig,
  incrementalViewOf,
} from "./rows/incremental";
export {
  EMPTY_PINNED_ROWS,
  PINNED_SUMMARY_KEY_PREFIX,
} from "./rows/pinnedSummaryRows";
export { visibleRowActions } from "./rows/rowActions";
export type { MergedRowActions } from "./rows/rowActionsRuntime";
export {
  commitRowPin,
  ROW_PIN_STORE_OPTIONS,
  rowMutationActions,
  rowPinActions,
  rowPinningBlockedWarning,
  rowPinningRequested,
  rowPinningUrlSync,
  withRowMutationActions,
  withRowPinActions,
} from "./rows/rowActionsRuntime";
export type { RowClickProps } from "./rows/rowClickProps";
export { rowClickProps } from "./rows/rowClickProps";
export { rowEditingSignature } from "./rows/rowPresentation";
export type {
  RowMoveDrop,
  RowMoveView,
  RowReorderAnnouncements,
} from "./rows/rowReorderPolicy";
export {
  defaultRowReorderAnnouncements,
  resolveRowMove,
  rowMoveMenu,
  rowReorderAnnouncements,
} from "./rows/rowReorderPolicy";
export { dispatchRowMove, rowMoveView } from "./rows/rowReorderRuntime";
export { rowStyleArmed } from "./rows/rowStyle";
export {
  boundFilter,
  joinFilters,
  type RowFilter,
  type RowTest,
} from "./rows/rowTest";
export { compareValues } from "./sort/compare";
export { deriveSortByOptions, toolbarSortOptions } from "./sort/sortByOptions";
export { nextSortLevels, singleSort } from "./sort/sortLevels";
export type {
  DataTier,
  FilterOptionsLoader,
  LoadedFilterOption,
  QueryEmitter,
} from "./source/dataTier";
export {
  createFilterOptionsLoader,
  createQueryEmitter,
  resolveDataTier,
  warnDataTierMisuse,
} from "./source/dataTier";
export type {
  FrontendSource,
  FrontendSourceConfig,
  FrontendSourceFrame,
  FrontendSourceViewState,
} from "./source/frontendSource";
export {
  createFrontendSource,
  createFrontendSourceWith,
  resolvePaginationMode,
} from "./source/frontendSource";
export { applyQuerySupport } from "./source/queryContract";
export type {
  QueryGroupsPage,
  ServerGroupEntriesOptions,
} from "./source/queryGroups";
export { serverGroupEntries } from "./source/queryGroups";
export type {
  QuerySource,
  QuerySourceAnswer,
  QuerySourceConfig,
  QuerySourceFrame,
} from "./source/querySource";
export { createQuerySource } from "./source/querySource";
export type {
  ResponseAggregateOps,
  ResponseAggregateOpsInput,
} from "./source/responseAggregateOps";
export { createResponseAggregateOps } from "./source/responseAggregateOps";
export type {
  AppendStash,
  CursorTrail,
  FirstLoadLatch,
  TableQueryInput,
} from "./source/serverRequest";
export {
  appendBaseKey,
  appendedRows,
  buildTableQuery,
  canRequestCursorPage,
  clampedPage,
  createFirstLoadLatch,
  cursorHasMore,
  cursorTrailKey,
  effectiveQueryAggregates,
  EMPTY_CURSOR_TRAIL,
  queryAggregationSource,
  queryGroupBy,
  recordCursor,
  staleAppendStash,
} from "./source/serverRequest";
export { createServerSource } from "./source/serverSource";
export type {
  TableData,
  TableDataConfig,
  TableDataPlan,
} from "./source/tableData";
export {
  activeTierValue,
  createTableData,
  INACTIVE_TIER_ROWS,
  tierRows,
} from "./source/tableData";
export { createViewNotifier, type ViewNotifier } from "./source/viewNotifier";
export { createControllableStore } from "./state/controllableStore";
export { fillSlot, tableErrorState } from "./state/errorState";
export { collectFeatureNotices } from "./state/featureNotices";
export { createLocalTableViewStore } from "./state/localViewStore";
export {
  commitRowRekeys,
  onRowRekeyMoves,
  onRowRekeys,
  rekeyedIds,
  rekeyIdList,
  rekeyIdMap,
  rekeyIdRecord,
  rekeyIdSet,
  rekeyRowIdSet,
  rekeyRowPins,
  rekeyTableRows,
  type RowRekeyable,
  type RowRekeyHandler,
  type RowRekeyMoves,
  rowRekeyMoves,
} from "./state/rowRekeys";
export {
  groupsCollapsedToDepth,
  headerSelectionOf,
  idSetReader,
  initialColumnLayout,
  readStoredColumnLayout,
  rowPinSideOf,
  sameRowPins,
  sanitizeStoredLayout,
  toggleId,
  toggleIds,
  withColumnHidden,
  withColumnMoved,
  withColumnOrder,
  withColumnPinned,
  withColumnWidth,
  writeStoredColumnLayout,
} from "./state/tableStores";
export { FakeSocket } from "./stream/fakes";
export type {
  LazyChildrenController,
  LazyChildrenSnapshot,
} from "./tree/lazyChildren";
export { createLazyChildrenController } from "./tree/lazyChildren";
export {
  NESTED_TABLE_DEFAULT_LABEL,
  nestedTableLabel,
} from "./tree/nestedTableDefaults";
export { treeRowAria, treeTableAria } from "./tree/treeRows";
export type { TreeExpansionActions } from "./tree/treeRuntime";
export { treeExpansionActions } from "./tree/treeRuntime";
export { resetHistoryAdapter, resolveUrlAdapter } from "./url/historyAdapter";
export type {
  SavedViewsController,
  SavedViewsSnapshot,
} from "./url/savedViewsController";
export { createSavedViewsController } from "./url/savedViewsController";
export { savedViewsErrorText } from "./url/savedViewsErrorText";
export type {
  SavedViewGlyph,
  SavedViewRenameController,
  SavedViewRenameSnapshot,
  SavedViewRowControlModel,
  SavedViewRowControlsInput,
} from "./url/savedViewsPanelModel";
export {
  createSavedViewRenameController,
  SAVED_VIEW_GLYPH_PATHS,
  savedViewRowControls,
} from "./url/savedViewsPanelModel";
export { forwardUrlAdapter, givenUrlAdapter } from "./url/screenHolders";
export { PARAM_SORT } from "./url/urlParams";
export {
  activeRowSlice,
  columnLayoutSlice,
  densitySlice,
  groupCollapseSlice,
  rowPinningSlice,
  viewModeSlice,
} from "./url/viewStateSlices";
export type { UrlSliceStore, ViewStateSource } from "./url/viewStateStore";
export {
  createTableViewStore,
  createUrlSliceStore,
} from "./url/viewStateStore";
export { isComposingKey } from "./utils/composingKey";
export { resetDevWarnings } from "./utils/devWarn";
export { isBrowser, safeLocalStorage } from "./utils/env";
export { focusedControl, focusedElement } from "./utils/focusedElement";
export { normalizeLocaleTag, resolveLocaleTag } from "./utils/localeTag";
export { mergeProps } from "./utils/mergeProps";
export { ownElements, tableRootOf } from "./utils/ownElements";
export { reportFailure } from "./utils/reportFailure";
export { safeDecode } from "./utils/safeDecode";
export {
  type CoreCustomLayoutItemProps,
  type CoreCustomLayoutView,
  type CoreCustomLayoutVirtual,
  type CustomLayoutLine,
  measuredItemsPerLine,
  pageItemsOf,
  VIEW_ITEM_SELECTOR,
} from "./views/customLayout";
export {
  activeViewMode,
  BUILT_IN_VIEW_MODES,
  type BuiltInViewMode,
  DEFAULT_LINE_SIZE,
  DEFAULT_VIEW_MODE,
  defaultViewMode,
  type ResolvedViewMode,
  resolveViewModes,
  showsCards,
  type ViewModeDef,
  VIEWS_FEATURE,
  VIEWS_STATE,
  type ViewsContribution,
  type ViewsFeatureState,
  type ViewsOptions,
} from "./views/viewModes";
export {
  type CardGrid,
  observeCardGrid,
  ONE_CARD_PER_LINE,
  readCardGrid,
  sameCardGrid,
} from "./virtual/cardGridReader";
export {
  type CardLine,
  cardLineEstimate,
  type CardLineItem,
  cardLineItems,
  type CardLineMark,
  cardLineMark,
  cardLineMeasure,
  cardLineOf,
  cardLineOverscan,
  cardLineWindow,
  cardRowWindow,
  lastCardLineItem,
  planCardLines,
} from "./virtual/cardLines";
export { estimateFromRowHeight } from "./virtual/itemSize";
export {
  bindMobileCardList,
  mobileCardListStyle,
} from "./virtual/mobileCardList";
export {
  resolveVirtualRows,
  virtualColumnSpan,
} from "./virtual/virtualTableModel";

/* ── Types and values the binding entry's signatures hand back ── */
export type {
  BulkActionOutcome,
  BulkActionRunnerOptions,
} from "./actions/bulkActionRunner";
export type { TableCommandOptions } from "./actions/commandRegistry";
export type {
  ContextMenuActions,
  ContextMenuModelOptions,
} from "./actions/contextMenuModel";
export { contextMenuItems } from "./actions/contextMenuModel";
export type {
  ContextMenuKeyEvent,
  ContextMenuMoveEvent,
  ContextMenuPointerEvent,
  ContextMenuPressEvent,
  ContextMenuRegionHandlers,
  ContextMenuState,
  ContextMenuTriggerHandlers,
} from "./actions/contextMenuOpenController";
export type { Shortcut } from "./actions/shortcuts";
export type {
  AggregationSourceSupport,
  ResolvedAggregatable,
} from "./aggregate/aggregatable";
export type { GroupAggregatesMapper } from "./aggregate/aggregate";
export type { AggregationModelInput } from "./aggregate/aggregationModel";
export type { ColumnDragRowAttrs } from "./columns/columnReorderModel";
export type { ColumnResizeHandleOptions } from "./columns/columnResize";
export type { TableLayout } from "./columns/visibleColumns";
export type { CapabilitySource } from "./contracts/source";
export type {
  BatchEditSnapshot,
  BatchEditStore,
  BatchEditStoreOptions,
  BatchPendingDrafts,
} from "./editing/batchEditing";
export type {
  CellEditCommit,
  CellEditor,
  CellEditorOption,
  CellEditTarget,
} from "./editing/cellEditing";
export { normalizeEditorOptions } from "./editing/cellEditing";
export type {
  DirtyCellState,
  DirtyCellStoreOptions,
} from "./editing/dirtyCells";
export type {
  CellEditingState,
  CellSaveState,
  EditableCellController,
  EditableCellMode,
  EditActivation,
  EditConflictLabels,
  EditingBundle,
  EditValidationState,
} from "./editing/editableCell";
export type {
  ContestedEditCell,
  EditConflictSnapshot,
  EditConflictState,
  ReconcileLiveBatchEdit,
  ReconcileLiveEdit,
  ReconcileLiveRowEdit,
} from "./editing/editConflictView";
export { isRowContested } from "./editing/editConflictView";
export type {
  CellValidator,
  EditConflict,
  EditConflictChange,
  EditConflictChoice,
  EditConflictHandler,
  EditConflictPolicy,
  EditEvent,
  EditEventHandler,
  EditingOptions,
  EditLifecycle,
  EditUnit,
  ValidationTarget,
} from "./editing/editContracts";
export type {
  EditHistoryController,
  EditHistoryControllerOptions,
  EditHistoryEntry,
  EditHistorySnapshot,
  EditHistoryState,
} from "./editing/editHistory";
export type {
  CellConflictAsk,
  EditorAriaState,
  EditorDraftControl,
  RowEditControls,
} from "./editing/editingGate";
export { editorSelectOptions } from "./editing/editingGate";
export type {
  CellEditKeyAction,
  CellEditKeyOutcome,
  CellEditNavigation,
  CellEditSession,
  CellEditSessionOptions,
  CellEditSnapshot,
  CellSaveStatus,
  CellSaveStoreOptions,
  FailedCellSave,
} from "./editing/editSession";
export type {
  EditValidationStoreOptions,
  ValidationCheckResult,
} from "./editing/editValidation";
export type {
  RowEditSnapshot,
  RowEditStore,
  RowEditStoreOptions,
} from "./editing/rowEditing";
export type { ExportViewEntry } from "./export/exportWriter";
export type { ChecklistSource } from "./filters/checklistModel";
export type {
  BooleanChoice,
  BooleanFieldWidget,
  RangeFieldWidget,
  RangeOpArity,
  RangeOpLabelKeys,
  TextFieldWidget,
} from "./filters/filterWidgets";
export type {
  HeaderFilterOpenHost,
  OverlayDismissOptions,
} from "./filters/headerFilterOverlay";
export type { DateOp, NumberOp, TextOp } from "./filters/operators";
export {
  DATE_OP_LABEL_KEYS,
  DATE_OPS,
  NUMBER_OP_LABEL_KEYS,
  NUMBER_OPS,
  TEXT_OP_LABEL_KEYS,
  TEXT_OPS,
} from "./filters/operators";
export type { RangeOp, RangeWidgetState } from "./filters/rangeWidget";
export type {
  RELATIVE_PRESET_LABEL_KEYS,
  RelativePreset,
} from "./filters/relativeDates";
export { RELATIVE_NAMED } from "./filters/relativeDates";
export type { CellEdit } from "./focus/cellEdits";
export type { CellNavigationChannelsOptions } from "./focus/cellNavigationRuntime";
export type { ContextMenuCopyFocus } from "./focus/contextMenuCopy";
export type { GridKeyPress } from "./focus/gridFocus";
export type { GridFocusControllerOptions } from "./focus/gridNavigation";
export type {
  CellFillHandlerOptions,
  CellPasteHandlerOptions,
} from "./focus/pasteRange";
export type { FormulaErrorCode, FormulaValue } from "./formula/evaluate";
export { FORMULA_ERRORS } from "./formula/evaluate";
export type { FormulaColumnSpec } from "./formula/formulaColumn";
export type { GroupCollapseActions } from "./grouping/groupCollapse";
export type { GroupingShowMoreTarget } from "./grouping/groupingProjection";
export type {
  GroupedRowModel,
  GroupingAggregates,
  GroupingRuntimeSource,
} from "./grouping/groupingRuntime";
export type { GroupByInput } from "./grouping/groupKeys";
export type {
  PaginationInfo,
  PaginationItem,
} from "./pagination/paginationMath";
export type {
  PivotColumnLeaf,
  PivotColumnNode,
  PivotOptions,
  PivotResult,
  PivotRow,
  PivotRowKind,
} from "./pivot/pivotModel";
export { pivot } from "./pivot/pivotModel";
export type { PivotUrlState } from "./pivot/pivotUrlCodec";
export type { ChangedCellFlashOptions } from "./rows/changedCellFlash";
export type { IncrementalView } from "./rows/incremental";
export type { PinnedRows } from "./rows/pinnedSummaryRows";
export type { RowPinLabels } from "./rows/rowActionsRuntime";
export type { EditableCellEditing } from "./rows/rowEditingDigest";
export type {
  RowGroupMoveHandler,
  RowMoveConfirmHandler,
  RowMovePolicy,
  RowReorderOptions,
  RowTreeMoveHandler,
} from "./rows/rowMove";
export type { RowReorderDecision } from "./rows/rowReorderPolicy";
export type { InfiniteQueryLike, PageSelector } from "./source/dataTier";
export type { Slot, TableErrorState } from "./state/errorState";
export type { LayoutStorage } from "./state/tableStores";
export type { TableViewState, TableViewStateConfig } from "./state/viewState";
export type { StreamSocket, StreamSocketEvent } from "./stream/connect";
export type { LazyChildrenOptions } from "./tree/lazyChildren";
export type {
  PaginatedResponse,
  PaginationMode,
  SortByOption,
  TableQueryParams,
} from "./types";
export type {
  SavedViewMigration,
  SavedViewsControllerOptions,
  SavedViewsStore,
} from "./url/savedViewsController";
export type { UrlStateAdapter } from "./url/urlStateAdapter";
export type {
  TableViewStore,
  UrlSliceSpec,
  ViewStateSubscription,
} from "./url/viewStateStore";
export type { Props } from "./utils/mergeProps";
export type { ElementRef } from "./virtual/mobileCardList";

// Binding plumbing: controllers, models and helpers the framework bindings
// import, which an application does not.
export * from "./bindingExports";
export * from "./columnFilterExports";
export * from "./panelFeatureExports";
export * from "./rowFeatureExports";

// Types this entry's own signatures hand back.
export type { RowReorderControllerOptions, RowReorderHandler } from "./index";
export { servedCapabilities } from "./source/capabilities";

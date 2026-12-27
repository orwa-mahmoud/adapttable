/** Structural Chrome, kit slots, models and live controllers. @packageDocumentation */
export { AdaptLiveRegion } from "./a11y/liveRegion";
export { AdaptTableStatusAnnouncer } from "./a11y/tableStatusAnnouncer";
export {
  type BulkBarRunner,
  injectBulkBarRunner,
} from "./actions/bulkBarRunner";
export {
  type CommandPaletteInjectOptions,
  injectCommandPalette,
  OPEN_PALETTE_COMMAND,
  type TableCommandPalette,
} from "./actions/commandPalette";
export {
  AdaptCommandPaletteChrome,
  type CommandPaletteSlots,
  type CommandPaletteSurfaceProps,
} from "./actions/commandPaletteChrome";
export {
  AdaptContextMenuChrome,
  type ContextMenuItemSlotProps,
  type ContextMenuRow,
  type ContextMenuSlots,
  type ContextMenuSurfaceSlotProps,
  injectMenuAtPoint,
  injectMenuOutsidePress,
} from "./actions/contextMenuChrome";
export {
  AdaptCommandEmpty,
  AdaptCommandField,
  type CommandInputSlotProps,
  type CommandItemSlotProps,
  commandPaletteInputValue,
} from "./actions/kitCommandPaletteShared";
export {
  ADAPTTABLE_PALETTE_OPEN,
  type PaletteOpenState,
} from "./actions/paletteState";
export {
  withCommandPaletteView,
  withContextMenuView,
} from "./actions/regionViews";
export { rowActionsFor, type RowActionsOptions } from "./actions/rowActions";
export {
  ADAPTTABLE_CONTEXT_MENU,
  injectLiveContextMenu,
  injectTableContextMenu,
  type TableContextMenu,
  type TableContextMenuOptions,
} from "./actions/tableContextMenu";
export {
  AdaptAssistantComposer,
  type AssistantComposerProps,
} from "./assistant/assistantComposer";
export { AdaptAssistantContent } from "./assistant/assistantIcons";
export {
  AdaptAssistantAlwaysAllowed,
  AdaptAssistantMessage,
  AdaptAssistantReceipt,
  AdaptAssistantWorking,
  AdaptSpeakerMark,
} from "./assistant/assistantMessages";
export {
  FLOATING_MIN_WIDTH,
  floatingFits,
  floatingStyle,
  injectAssistantFloatingFits,
  launcherStyle,
} from "./assistant/assistantPlacement";
export {
  type TableAssistantBadgeProps,
  type TableAssistantButtonProps,
  type TableAssistantComposerProps,
  type TableAssistantLanguageChipProps,
  type TableAssistantMenuItem,
  type TableAssistantMenuProps,
  type TableAssistantPanelProps,
  type TableAssistantSheetProps,
  type TableAssistantSlots,
  type TableAssistantWindowProps,
} from "./assistant/assistantSlots";
export {
  AdaptBootstrapApprovalAction,
  AdaptBootstrapApprovalButton,
  AdaptBootstrapApprovalList,
  BOOTSTRAP_AGENT_APPROVAL_SLOTS,
} from "./assistant/bootstrapApprovalControls";
export {
  type ConversationScroll,
  injectConversationScroll,
} from "./assistant/conversationScroll";
export {
  accentTableAssistantProps,
  assistantExamplesSelect,
  assistantSelectValue,
  assistantTextareaValue,
  closeDialogOnEscape,
  tableAssistantButtonInlineStyle,
} from "./assistant/kitAssistantShared";
export {
  AdaptNativeExamples,
  AdaptNativeSheet,
} from "./assistant/nativeAssistant";
export {
  AdaptAssistantBadge,
  AdaptAssistantPanel,
} from "./assistant/plainSurfaces";
export {
  AdaptTableAssistantChrome,
  type TableAssistantChromeProps,
} from "./assistant/tableAssistantChrome";
export { AdaptAttrs } from "./attrs";
export {
  AdaptBootstrapAssistantBadge,
  AdaptBootstrapAssistantPanel,
  AdaptBootstrapAssistantWindow,
} from "./bootstrap/assistantSurfaces";
export {
  AdaptBootstrapCommandInput,
  AdaptBootstrapCommandItem,
  AdaptBootstrapCommandPaletteButton,
} from "./bootstrap/commandControls";
export {
  AdaptBootstrapBatchEditButton,
  AdaptBootstrapRowEditButton,
} from "./bootstrap/editButtons";
export {
  AdaptBootstrapHeaderFilterRange,
  AdaptBootstrapHeaderFilterSearch,
  AdaptBootstrapHeaderFilterSelect,
} from "./bootstrap/headerFilterControls";
export {
  AdaptBootstrapSidePanelClose,
  AdaptBootstrapSidePanelFrame,
  AdaptBootstrapSidePanelTab,
} from "./bootstrap/sidePanel";
export {
  AdaptCell,
  AdaptFooter,
  AdaptHeader,
  AdaptHeaderActions,
  type ResolvedRenderer,
  resolveRenderer,
} from "./cell";
export {
  AdaptColumnGroupToggleChrome,
  type ColumnGroupToggleButtonProps,
  type ColumnGroupToggleProps,
  type ColumnGroupToggleSlots,
} from "./columns/columnGroupToggle";
export {
  type ColumnRenameEditorOptions,
  type ColumnRenameEditorState,
  injectColumnRenameEditor,
} from "./columns/columnMenu";
export {
  AdaptColumnMenuEdgeRowModel,
  AdaptColumnMenuModel,
  AdaptColumnMenuRowModel,
} from "./columns/columnMenuModels";
export {
  type ColumnResizeHandleProps,
  injectColumnResize,
} from "./columns/columnResize";
export { AdaptControl } from "./control";
export {
  AdaptAgentApprovalChrome,
  type AgentApprovalChromeProps,
  type AgentApprovalListProps,
  type AgentApprovalSlots,
} from "./editing/agentApprovalChrome";
export {
  AdaptApprovalReviewChrome,
  type ApprovalReviewChromeProps,
  type ApprovalReviewSlots,
} from "./editing/approvalReviewChrome";
export { type CustomEditorMoves } from "./editing/cellEditorOutlet";
export {
  AdaptCellConflictNotice,
  AdaptEditableCellGate,
  type CellConflictNoticeProps,
  commitBooleanDraft,
  type EditableCellActivateProps,
  type EditableCellButtonProps,
  type EditableCellSlots,
  editorBusyProps,
  editorValidationProps,
  type LabeledEditableCellEditorCtrl,
  multiDraftFromSelect,
  stopEditKeys,
} from "./editing/editableCellGate";
export {
  AdaptMultiSelectEditorChrome,
  type MultiSelectEditorCheckboxProps,
  type MultiSelectEditorSlots,
} from "./editing/multiSelectEditorChrome";
export {
  AdaptBatchEditBarChrome,
  AdaptBatchEditCell,
  AdaptRowEditActionsChrome,
  AdaptRowEditCell,
  type BatchEditBarProps,
  type BatchEditBarSlots,
  type BatchEditButtonProps,
  type RowEditActionsProps,
  type RowEditActionsSlots,
  type RowEditButtonProps,
  type RowEditConflict,
  type RowEditControls,
  rowEditControls,
  type RowEditControlsOptions,
} from "./editing/rowEditGate";
export {
  type RowEditButtonFace,
  type RowEditButtonSlotProps,
} from "./editing/rowEditGlyphs";
export { rowEditingSignature, rowIsDirty } from "./editing/rowEditingHelpers";
export { AdaptExportAnnouncer } from "./export/exportAnnouncer";
export {
  AdaptExportProgressChrome,
  type ExportProgressSlots,
} from "./export/exportProgressChrome";
export { createAdapterAgentApprovalFeature } from "./features/agentApproval";
export { createAdapterTableAssistantFeature } from "./features/tableAssistant";
export {
  AdaptChecklistChrome,
  type ChecklistSlots,
} from "./filters/checklistChrome";
export {
  AdaptAutoFilterFormModel,
  AdaptBooleanFilterFieldModel,
  AdaptFilterOptionsModel,
  AdaptMultiSelectFilterFieldModel,
  AdaptRangeFilterFieldModel,
  AdaptSelectFilterFieldModel,
  AdaptTextFilterFieldModel,
  createFilterFieldId,
} from "./filters/filterFieldModels";
export {
  AdaptFilterHeaderControlModel,
  AdaptFilterHeaderRowModel,
  injectTableHostDisplay,
} from "./filters/filterHeaderModels";
export {
  AdaptFilterHeaderChrome,
  AdaptFilterHeaderControlChrome,
  type FilterHeaderSlots,
} from "./filters/filterHeaderRow";
export { AdaptFilterOptionsError } from "./filters/filterOptionsError";
export { AdaptFiltersControlHost } from "./filters/filtersControl";
export {
  AdaptFilterTreeChrome,
  type AngularFilterTreeDisclosureProps,
  type FilterTreeSlots,
} from "./filters/filterTreeChrome";
export {
  AdaptChecklistFilterFieldModel,
  type AdapterFiltersFeature,
  AdaptFilterWidgetFormModel,
  type FilterWidget,
  withFilterWidgets,
} from "./filters/filterWidgets";
export {
  type HeaderFilterTrigger,
  injectHeaderFilterTrigger,
} from "./filters/headerFilterTrigger";
export { AdaptUnderTrigger } from "./filters/placeUnderTrigger";
export {
  type FiltersControlParts,
  type FiltersMode,
  type FiltersView,
  filtersViewFor,
  type FiltersViewInput,
} from "./filters/tableFilters";
export {
  AdaptFindBarChrome,
  AdaptFindField,
  type FindBarSlots,
  type FindButtonSlotProps,
} from "./find/findBar";
export {
  AdaptColumnSelectCheckboxChrome,
  type ColumnSelectCheckboxProps,
  columnSelectLabel,
  type ColumnSelectSlots,
} from "./focus/columnSelectCheckbox";
export { AdaptComposingKeys } from "./focus/composingKeys";
export { closeOnEscape, injectOutsidePress } from "./focus/dismiss";
export { AdaptFieldEscape } from "./focus/fieldEscape";
export {
  AdaptFillHandleChrome,
  type FillHandleChromeProps,
  type FillHandleFocus,
  type FillHandleSlotProps,
  type FillHandleSlots,
} from "./focus/fillHandle";
export { AdaptFloatingDetails } from "./focus/floatingDetails";
export {
  AdaptGridFocusAnnouncer,
  type GridFocusAnnouncement,
} from "./focus/gridFocusAnnouncer";
export { keepFocusNear } from "./focus/keepFocusNear";
export {
  type MenuDisclosure,
  menuDisclosure,
  type MenuElements,
} from "./focus/menuDisclosure";
export { AdaptMenuKeys, AdaptPanelFocus } from "./focus/panelFocus";
export { selectionStatsOf } from "./focus/selectionStats";
export {
  AdaptSelectionStatsChrome,
  type SelectionStatsSlots,
} from "./focus/selectionStatsBar";
export {
  AdaptStatusBarChrome,
  type StatusBarSlots,
} from "./focus/statusBarChrome";
export { AdaptSelectionStatsBar, AdaptStatusBar } from "./focus/statusBarParts";
export {
  AdaptGroupHeaderCardModel,
  AdaptGroupHeaderRowModel,
} from "./grouping/groupHeaderModels";
export {
  AdaptGroupingPanelChrome,
  type AngularGroupingPanelAggregationItemProps,
  type AngularGroupingPanelSurfaceProps,
  type GroupingPanelSlots,
} from "./grouping/groupingPanelChrome";
export {
  type GroupingPanelStateOptions,
  injectGroupingPanelState,
} from "./grouping/groupingPanelState";
export {
  AdaptGroupMoreButtonChrome,
  type GroupMoreButtonProps,
  type GroupMoreButtonSlotProps,
  type GroupMoreButtonSlots,
} from "./grouping/groupMoreButton";
export { AdaptGroupToggleSpacer } from "./grouping/groupToggleSpacer";
export {
  type GroupingOptions,
  injectGrouping,
  type TableGrouping,
} from "./grouping/tableGrouping";
export { injectDrawn, injectHydrated } from "./hooks/drawn";
export { injectElementId } from "./hooks/elementId";
export { AdaptIcon } from "./icon";
export {
  closeWithTable,
  type OverlayList,
  whenTakenAway,
} from "./layout/closeWithTable";
export {
  AdaptDataTableShell,
  type BodyCellView,
  type BodyRow,
  type BodySlot,
  type DataTableSurface,
  type RowActionsCell,
  type TableEmptyContext,
  type TableErrorContext,
  type TableView,
} from "./layout/dataTableShell";
export {
  type AdaptDesktopSlots,
  AdaptDesktopStructure,
} from "./layout/desktopStructure";
export { AdaptDesktopTableModel } from "./layout/desktopTableModel";
export {
  AdaptHeaderTemplate,
  AdaptHeaderTemplateSlot,
} from "./layout/headerTemplate";
export type { KitEnvironment } from "./layout/kitEnvironment";
export {
  AdaptDesktopTableHost,
  AdaptMobileCardsHost,
  provideAdaptTableState,
} from "./layout/kitHosts";
export { AdaptMobileCardsModel } from "./layout/mobileCardsModel";
export {
  type AdaptMobileSlots,
  AdaptMobileStructure,
} from "./layout/mobileStructure";
export { injectPopoverSpace } from "./layout/popoverSpace";
export { AdaptSearchHost } from "./layout/searchHost";
export {
  AdaptSidePanelChrome,
  AdaptSidePanelLayout,
  type SidePanelCloseSlotProps,
  type SidePanelFrameSlotProps,
  type SidePanelSlots,
  type SidePanelTabSlotProps,
} from "./layout/sidePanelChrome";
export { AdaptSortChoiceHost } from "./layout/sortChoice";
export { AdaptTableRegion } from "./layout/tableRegion";
export {
  type RuntimeGrouping,
  type RuntimeTableOptions,
  tableRuntimeFor,
} from "./layout/tableRuntime";
export { AdaptTableSurface, scrollBoxStyle } from "./layout/tableSurface";
export {
  injectTableSurfaceHost,
  type TableSurfaceHostOptions,
  type TableSurfaceView,
} from "./layout/tableSurfaceHost";
export { AdaptExtraRowContent } from "./rows/extraRowContent";
export { AdaptNativeMoveMenu } from "./rows/nativeMoveMenu";
export {
  type ActionItem,
  AdaptActionIcon,
  bulkActionItems,
  type RowActionIcon,
  rowActionIcon,
  rowActionItems,
} from "./rows/rowActionIcon";
export { AdaptRowActionsHost } from "./rows/rowActionsHost";
export {
  injectRowMoveMenuSession,
  type RowMoveMenuSession,
  type RowMoveMenuSessionOptions,
} from "./rows/rowMoveMenuSession";
export {
  injectRowReorder,
  type RowReorderState,
  type RowReorderStateOptions,
} from "./rows/rowReorder";
export {
  AdaptRowReorderAnnouncer,
  AdaptRowReorderButtonsChrome,
  AdaptRowReorderHandleChrome,
  type RowReorderButtonsProps,
  type RowReorderButtonsSlots,
  type RowReorderHandleProps,
  type RowReorderHandleSlotProps,
  type RowReorderHandleSlots,
} from "./rows/rowReorderHandle";
export {
  injectTableRowPinning,
  type TableRowPinningOptions,
} from "./rows/tableRowPinning";
export { AdaptSelectionCheckboxHost } from "./selection/selectionCheckbox";
export { AdaptSlot } from "./slots";
export {
  AdaptRowDetail,
  injectRowDetail,
  type RowDetailInjectOptions,
  type TableRowDetail,
} from "./tree/tableRowDetail";
export { injectTree, type TableTree, type TreeOptions } from "./tree/tableTree";
export { AdaptTreeCellChrome } from "./tree/treeCell";
export {
  AdaptTreeToggleChrome,
  type TreeToggleButtonProps,
  type TreeToggleProps,
  type TreeToggleSlots,
} from "./tree/treeToggle";
export {
  AdaptSavedViewGlyph,
  AdaptSavedViewsPanelChrome,
  type SavedViewsPanelSlots,
} from "./url/savedViewsPanelChrome";
export { AdaptColumnSpacer } from "./virtual/columnSpacer";
export {
  type ColumnWindow,
  type ColumnWindowOptions,
  injectColumnWindow,
} from "./virtual/columnWindow";
export {
  injectMeasuredWindowScrollMargin,
  type MeasuredWindowScrollMarginOptions,
} from "./virtual/windowScrollMargin";
export {
  ACTIONS_COLUMN_KEY,
  type ColumnMenuChoice,
  type ColumnMenuItem,
  type ColumnMenuLabels,
  type ColumnMenuRow,
  defaultFilterRegistry,
  type ExportRequest,
  filterLabel,
  filterWidgetKind,
  type FilterWidgetRenderProps,
  joinRelativeToken,
  pinnedSummaryPart,
  RELATIVE_PRESET_LABEL_KEYS,
  RELATIVE_PRESETS,
  renderRegisteredFilter,
  runRowAction,
  splitRelativeToken,
  treeCardStyle,
  windowGroupedEntries,
} from "@adapttable/core";
export {
  FLOATING_MENU_STYLE,
  floatMenu,
  placeBeside,
  type PlaceBesideOptions,
  type PlaceFloatingMenu,
  placeMenuAtPoint,
} from "@adapttable/core/binding";
export { offersAllMatching } from "@adapttable/core/binding";
export {
  CARD_CELL_STYLE,
  CARD_GRID_COLUMNS,
  CARD_GRID_STYLE,
  CARD_LINE_ATTRIBUTE,
  CARD_MIN_WIDTH_REM,
  cardListStyle,
  FULL_LINE_STYLE,
  LINE_START_STYLE,
} from "@adapttable/core/binding";
export {
  approvalReview,
  CHECKLIST_LIST_HEIGHT,
  devWarn,
  filterDefForColumn,
  filterOpLabel,
  partitionPinnedRows,
  REORDER_COLUMN_KEY,
} from "@adapttable/core/binding";
export {
  ACTIVE_FILTER_CHIPS,
  type ActiveFilterChipsSlotProps,
  AGENT_ALWAYS_ALLOW_STATE,
  AGENT_APPROVAL,
  AGENT_APPROVAL_STATE,
  AGENT_PROGRESS_STATE,
  AGENT_VIEW_STATE,
  type AgentAlwaysAllowState,
  type AgentApprovalButtonProps,
  type AgentApprovalProps,
  type AgentViewState,
  type AssemblyFns,
  assistantIsBusy,
  assistantIsUsable,
  BATCH_EDIT_BAR,
  bodyWindowKind,
  BULK_BAR,
  bulkActionErrorMessage,
  type BulkBarSlotProps,
  cellSpanMark,
  type ChecklistButtonProps,
  type ChecklistCheckboxProps,
  type ChecklistSearchProps,
  checklistSlice,
  type ChromeBodySlot,
  chromeColumnPlan,
  chromeFeatureNotices,
  chromeRenderModel,
  type ClickedOpener,
  COLUMN_GROUP_TOGGLE,
  COLUMN_HEADER_RENAME,
  COLUMN_MENU,
  COLUMN_SELECT,
  columnGroupHeaderCaption,
  type ColumnHeaderRenameSlotProps,
  columnLayoutFamilyList,
  columnMenuActions,
  type ColumnMenuOptions,
  columnMenuRows,
  type ColumnMenuSlotProps,
  type ColumnSelectCheckboxChromeProps,
  COMMAND_PALETTE_LIVE,
  CONTEXT_MENU_LIVE,
  copyContextMenuSelection,
  coreBulkActions,
  coreColumnMenu,
  coreGrouping,
  coreGroupingPanel,
  coreRowActions,
  coreSavedViews,
  defaultConfirm,
  defaultLabels,
  desktopBodySlots,
  desktopDetailMeasureRef,
  desktopRowMeasureRef,
  type DesktopRowWiringArgs,
  EDITABLE_CELL,
  type EditableCellSlotProps,
  editingFamilyList,
  estimateBodyItemSize,
  EXPAND_TOGGLE,
  expandChevronIcon,
  type ExpandToggleSlotProps,
  type ExportProgressSurfaceSlotProps,
  EXTRA_OVER_SPAN_ROW_STYLE,
  EXTRA_OVER_SPAN_STYLE,
  EXTRA_ROW_PARTS,
  extraHostFillStyle,
  eyeIcon,
  type FeatureListEntry,
  FILL_HANDLE,
  FILTER_DRAWER,
  FILTER_ENGINE_IMPL,
  FILTER_HEADER,
  FILTER_POPOVER,
  filterColumnMenuRows,
  type FilterHeaderClassNames,
  type FilterHeaderControlProps,
  type FilterHeaderMultiProps,
  type FilterHeaderOption,
  type FilterHeaderRangeProps,
  type FilterHeaderSearchProps,
  type FilterHeaderSelectProps,
  filteringFamilyList,
  type FilterOverlaySlotProps,
  FILTERS_CONTROL,
  FILTERS_FORM,
  FILTERS_ICON,
  type FiltersFormSlotProps,
  type FilterTreeButtonProps,
  type FilterTreeInputProps,
  type FilterTreeSelectProps,
  FilterTriggerToggleState,
  FIND_BAR,
  type FindBarProps,
  type FindButtonKind,
  type FindButtonProps,
  type FindSearchProps,
  flattenFeatures,
  GRIP_ICON,
  GROUP_HEADER_CARD,
  GROUP_HEADER_ROW,
  type GroupedFlatEntry,
  groupedHeaderCellStyle,
  groupedHeaderLabelStyle,
  groupedViewSource,
  type GroupHeaderCardSlotProps,
  type GroupHeaderRowSlotProps,
  groupIndentStyle,
  GROUPING_PANEL,
  type GroupingPanelAggregationRemoveProps,
  type GroupingPanelChecklistProps,
  type GroupingPanelChipProps,
  type GroupingPanelDropZoneProps,
  type GroupingPanelRemoveZoneProps,
  type GroupingPanelRestoreProps,
  type GroupingPanelSelectProps,
  type GroupingPanelSlotProps,
  type GroupingPanelState,
  groupRowParts,
  hasActiveHeaderFilter,
  headerFilterInsideSelector,
  headerFilterLabel,
  type HeaderGroupCell,
  hideAllColumns,
  type HtmlGroupedHeaderCell,
  htmlGroupedHeaderPlan,
  type IconDescriptor,
  insertExtraRows,
  insertExtrasBeforeRows,
  isComposingKey,
  isCurrentMatchCell,
  isDangerColor,
  isExtraEntry,
  isMatchedCell,
  isSelectedCell,
  type MergedCellStyle,
  mergedCellStyle,
  mobileCardListStyle,
  nextChecklistViewport,
  nextPinSide,
  orderedCardEntries,
  PIN_ICON,
  pinActionLabel,
  pinnedRowPart,
  pinnedRowSticky,
  printToolbarProps,
  renderedRowsOf,
  requestDensityChange,
  resolveBodyVirtualization,
  resolveDensity,
  resolveDisabledReason,
  resolveMobileLabel,
  resolveRowStyle,
  restoreFocusSoon,
  ROW_EDIT_ACTIONS,
  ROW_REORDER_ANNOUNCER,
  ROW_REORDER_BUTTONS,
  ROW_REORDER_HANDLE,
  type RowClickProps,
  rowClickProps,
  type RowMoveMenuSlotProps,
  type RowReorderMoveButtonProps,
  SAVED_VIEWS,
  savedViewsErrorText,
  type SavedViewsSlotProps,
  SEARCH_ICON,
  showAllColumns,
  showSimpleFilterFields,
  SIDE_PANEL,
  type SpeechInputHandle,
  type SpeechInputState,
  type SpeechInputStatus,
  standardFeatureList,
  STATUS_BAR,
  TABLE_ASSISTANT,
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
  TOOLBAR_EXTRAS,
  type ToolbarEntrySlotProps,
  TREE_CELL,
  TREE_TOGGLE,
  type TreeCellProps,
  undoRedoToolbarProps,
  unpinAllColumns,
  virtualizeIgnoredOnPage,
  visibleRowActions,
  watchClickedOpener,
  watchOverlayDismiss,
  withRowMutationActions,
  withRowPinActions,
} from "@adapttable/core/binding";
export {
  asBatchGesture,
  cellConflictAsk,
  dirtyMarkerView,
  editorInputType,
  focusEditorOnMount,
  formatMultiDraft,
  isBooleanEditor,
  isDraftChecked,
  isFirstEditableColumn,
  isMultiSelectEditor,
  isSelectEditor,
  readMultiDraft,
  resolveCellEditor,
  resolveEditableCellDisplay,
  resolveEditingArming,
  resolveRowEditTrigger,
  rowEditConflict,
  stopCellEditKeyboard,
} from "@adapttable/core/editing";
export {
  groupAggregateEntries,
  groupLeafCount,
  groupRowLayout,
  groupSelectionState,
} from "@adapttable/core/grouping";
export { resolveLabels } from "@adapttable/core/locale";

// Types this entry's own signatures hand back, named from their owning entry.
export type { FilterPanelOptions, HeaderFilterOptions } from "./kitFeatures";
export {
  cardsFeature,
  coreDensityChooser,
  coreExportCsv,
  coreFilters,
  coreFiltersOn,
  coreFindInTable,
  coreFullscreen,
  coreHeaderFilters,
  type RowActionsDrawn,
  rowActionsFeature,
  type RowActionsFeatureOptions,
  searchFeature,
  withRowActionButtons,
  withSelectionCheckbox,
} from "./kitFeatures";
export type {
  AdaptCellTemplate,
  AdaptTableFeature,
  AgentApprovalPending,
  AgentProgress,
  Attrs,
  BulkActionRunnerState,
  CardsImplementation,
  CellConflictAsk,
  CellContext,
  ColumnDef,
  ColumnDrag,
  ColumnGroup,
  ColumnHeaderEntry,
  ColumnInput,
  ColumnLayout,
  ColumnLayoutDrawing,
  DataTable,
  DataTableClassNames,
  editableCellController,
  EditableCellEditing,
  ExportProgressState,
  ExportTable,
  FeatureMountContext,
  FeatureNotice,
  FeatureState,
  FilterOptionsState,
  FooterContext,
  GridFocus,
  groupedHeader,
  GroupHeaderEntry,
  HeaderContext,
  HeaderEntry,
  InjectorOptions,
  MaybeSignal,
  MaybeSignalOptional,
  MobileCardContext,
  MobileCardField,
  MobileCardRenderer,
  NestedTable,
  NestedTableContext,
  NestedTableFor,
  Renderer,
  RowActionsContext,
  RowActionsRenderer,
  RowDetailContext,
  RowReorderLabels,
  RowSelection,
  SearchField,
  SearchImplementation,
  SearchInput,
  SlotComponent,
  SlotFills,
  SlotTable,
  StatusStripProps,
  TableAssistantAvatars,
  TableAssistantNode,
  TableAssistantProps,
  TableLabels,
  TableQueryHandler,
  TreeCellRequest,
  TreeDrawing,
  ViewBodyOutlet,
} from "@adapttable/angular";
export type {
  CommandPaletteOptions,
  ContextMenuOptions,
  PaginationControl,
  SidePanelPanel,
} from "@adapttable/angular/features";
export { DEFAULT_SHORTCUTS } from "@adapttable/core/binding";
export {
  filterEngineForDeclared,
  rangeFilterSpecs,
  textFilterSpecs,
} from "@adapttable/core/binding";
export { featureStateKey, slotRender } from "@adapttable/core/binding";

/* ── The pager kits draw, fed by the table or by injectPagination ── */
export {
  pagesInAll,
  paginationSlots,
  resolveTableLabels,
} from "@adapttable/core/binding";

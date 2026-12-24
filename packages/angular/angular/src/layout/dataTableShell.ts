/** Shared Angular signals and lifecycle above injectDataTable; kits own all rendered controls. */
import {
  AdaptCellTemplate,
  ADAPTTABLE_VIEW_BODY,
  type AdaptTableFeature,
  type Attrs,
  type BatchEditHandler,
  type CellEditHandler,
  COLUMN_MENU_TOOLBAR_STATE,
  type ColumnDef,
  type ColumnInput,
  type ColumnLayout,
  createFeatureResources,
  type DataTable,
  type DataTableClassNames,
  DENSITY_TOOLBAR_STATE,
  type DensityToolbar,
  type EditConflictHandler,
  type EditConflictPolicy,
  type EditHistoryImplementation,
  type EditHistoryOptions,
  EXPORT_TOOLBAR_STATE,
  type ExportToolbar,
  FEATURE_IMPLEMENTATIONS,
  featureImplementation,
  featureOptionsOf,
  type FeatureResources,
  type FindInTableImplementation,
  flattenColumns,
  FULLSCREEN_TOOLBAR_STATE,
  type FullscreenToolbar,
  type GridFocus,
  injectDataTableLean,
  injectDensity,
  type injectEditHistory,
  injectFullscreen,
  injectIsMobile,
  injectPrefersReducedMotion,
  injectRowMutations,
  injectSelection,
  injectTableDataLean,
  type LiveEditConflictInput,
  type MaybeSignalOptional,
  type MobileCardRenderer,
  mountTableFeatures,
  PRINT_TOOLBAR_STATE,
  type PrintToolbar,
  readMaybe,
  type RowActionsRenderer,
  type RowEditHandler,
  type RowSelection,
  SAVED_VIEWS_TOOLBAR_STATE,
  type SummaryRowFn,
  SURFACE_GRID,
  SURFACE_OCCUPIED,
  TABLE_STORE,
  type TableAssistantProps,
  tableFeaturesOf,
  type TableQueryHandler,
  UNDO_REDO_TOOLBAR_STATE,
  type UndoRedoToolbar,
  urlAdapterFor,
  type UrlStateAdapter,
  type ViewsAttachInput,
  type ViewsRuntime,
} from "@adapttable/angular";
import {
  type SidePanelOptions,
  type TreeFeatureOptions,
} from "@adapttable/angular/features";
import {
  ACTIONS_COLUMN_KEY,
  type ActiveFilterChip,
  type BulkAction,
  type CellNavigationChannelsOptions,
  type CellRange,
  type CellSpanAppearance,
  type ChipLabelResolver,
  type ColumnLayoutState,
  type ConfirmHandler,
  type Direction,
  type ExportCsvOptions,
  type ExtraFilters,
  type ExtraRow,
  type FilterDef,
  type FilterTypeSpec,
  type FrontendEngineFactory,
  type GetCellSpan,
  type PaginationMode,
  type PinnedRows,
  type RowAction,
  type RowActionsLayout,
  type RowHeight,
  type RowStyle,
  type SavedViewsControllerOptions,
  type SortByOption,
  sourceCapabilities,
  type TableDensity,
  type TableLabels,
  type TableQueryParams,
  type TableSource,
} from "@adapttable/core";
import {
  ACTIVE_FILTER_CHIPS,
  AGENT_APPROVAL,
  AGENT_APPROVAL_STATE,
  type AgentApprovalProps,
  applyFeatureNoticesAttribute,
  type AssemblyFns,
  BATCH_EDIT_BAR,
  BULK_BAR,
  type BulkBarSlotProps,
  chromeEmptyUnderHeader,
  chromeFeatureNotices,
  COLUMN_MENU,
  type ColumnMenuSlotProps,
  COMMAND_PALETTE_LIVE,
  CONTEXT_MENU_LIVE,
  createTableStore,
  defaultConfirm,
  type FeatureListEntry,
  featureLocaleLabelsOf,
  FILTER_DRAWER,
  FILTER_ENGINE,
  FILTER_HEADER,
  FILTER_POPOVER,
  FILTERS_FORM,
  FILTERS_ICON,
  FIND_BAR,
  type FindBarProps,
  type FindInTableState,
  flattenFeatures,
  GROUPING_PANEL,
  measuredToolbarHeight,
  MOUNT_STAGGER,
  type observeTablePrint,
  printToolbarProps,
  projectedGroupingSource,
  renderedRowsOf,
  REORDER_COLUMN_KEY,
  reportFailure,
  requestDensityChange,
  resolveDensity,
  resolveStickyToolbar,
  ROW_REORDER_ANNOUNCER,
  type RowMutationsState,
  rowPositions,
  sameItems,
  SAVED_VIEWS,
  type SavedViewsSlotProps,
  scrollResetKeys,
  SEARCH_ICON,
  selectionResetKey,
  type SelectionState,
  showsCards,
  SIDE_PANEL,
  type SidePanelSide,
  STATUS_BAR,
  stickyHeaderOffset,
  stickyToolbarStyle,
  TABLE_ASSISTANT,
  TOOLBAR_EXTRAS,
  type ToolbarEntrySlotProps,
  toolbarSortOptions,
  TREE_CELL,
  undoRedoToolbarProps,
  VIEWS_FEATURE,
  warnUnappliedColumnLayout,
  withRowMutationActions,
  withRowPinActions,
} from "@adapttable/core/binding";
import { DOCUMENT } from "@angular/common";
import {
  afterRenderEffect,
  ChangeDetectorRef,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  type OnInit,
  output,
  PendingTasks,
  type Signal,
  signal,
  type TemplateRef,
  untracked,
  viewChild,
} from "@angular/core";

import { mountForcedColorsStyles } from "../a11y/forcedColors";
import { type CommandPaletteInjectOptions } from "../actions/commandPalette";
import {
  COMMAND_PALETTE_VIEW,
  CONTEXT_MENU_VIEW,
} from "../actions/regionViewKeys";
import {
  ADAPTTABLE_CONTEXT_MENU,
  type TableContextMenuOptions,
} from "../actions/tableContextMenu";
import { type BatchEditBarProps } from "../editing/rowEditGate";
import type {
  FiltersMode,
  FiltersView,
  filtersViewFor,
} from "../filters/tableFilters";
import { selectionStatsOf } from "../focus/selectionStats";
import { onBrowser } from "../hooks/platform";
import { staggerMounted } from "../motion/mountStagger";
import { boxLoadMore } from "./boxLoadMore";
import {
  createdInBrowser,
  loadDefaultWindow,
  observeAwaitedPrint,
  wantsDefaultWindow,
  type WindowFacts,
} from "./defaultWindow";
import type { KitEnvironment } from "./kitEnvironment";
import { lastingOptions } from "./lastingOptions";
import { warnMissingCode } from "./missingCode";
import { wireScrollReset } from "./scrollReset";
import {
  bodyWindowFor,
  buildSurfaceBody,
  type TableSurfaceView,
} from "./tableSurfaceHost";
import type { AwaitedWindow } from "./windowedBody";
export type {
  BodyCellView,
  BodyRow,
  BodySlot,
  RowActionsCell,
} from "./tableSurfaceHost";
import type { TableGrouping } from "../grouping/tableGrouping";
import { frontendRowModelOf } from "../source/rowModel";
import { rowDetailOver } from "../tree/tableRowDetail";
import type { TableTree } from "../tree/tableTree";
import { injectColumnWindow } from "../virtual/columnWindow";
import { injectMeasuredWindowScrollMargin } from "../virtual/windowScrollMargin";
import { tableRuntimeFor } from "./tableRuntime";

/** What an `#error` template is handed. @public */
export interface TableErrorContext {
  /** The failure. */
  readonly $implicit: Error;
  /** Ask again, when the source can. */
  readonly retry: (() => void) | undefined;
  /** Whether a retry is on its way. */
  readonly retrying: boolean;
}

/** What an `#empty` template is handed. @public */
export interface TableEmptyContext {
  /** Whether a search or a filter hides every row. */
  readonly $implicit: boolean;
  /** Clear the search and the filters. */
  readonly clear: () => void;
}

/** A required kit-rendered surface exposes its native scroll element. @public */
export interface DataTableSurface {
  readonly scrollElement: () => HTMLElement | null | undefined;
}

function historyFor<TRow>(
  implementation: EditHistoryImplementation | undefined,
  featureOptions: Readonly<Record<string, unknown>>,
  live: Signal<Readonly<Record<string, unknown>>>,
  table: DataTable<TRow>,
  injector: Injector
): ReturnType<typeof injectEditHistory<TRow>> | undefined {
  if (
    implementation === undefined ||
    featureOptions.editHistory === undefined ||
    featureOptions.editHistory === false
  )
    return undefined;
  return implementation.inject<TRow>(
    computed(() => ({
      editHistory: live().editHistory as
        boolean | EditHistoryOptions | undefined,
      columns: table.allColumns(),
      getRowId: table.rowKey,
      onCellEdit: featureOptions.onCellEdit as
        CellEditHandler<TRow> | undefined,
    })),
    { injector: injector }
  );
}

/** Record inline, row and batch writes as their respective core gestures. */
function editingOptionsFor<TRow>(
  featureOptions: Readonly<Record<string, unknown>>,
  history: ReturnType<typeof injectEditHistory<TRow>> | undefined,
  implementation: EditHistoryImplementation | undefined,
  rowKey: (row: TRow) => string
): Readonly<Record<string, unknown>> {
  // An undo goes back through the cell channel: without one there is nothing
  // to record for.
  if (!history || !implementation || !featureOptions.onCellEdit)
    return featureOptions;
  const onRowEdit = featureOptions.onRowEdit as
    RowEditHandler<TRow> | undefined;
  return {
    ...featureOptions,
    onCellEdit: history().onCellEdit,
    onRowEdit:
      onRowEdit &&
      ((row: TRow, patch: Parameters<RowEditHandler<TRow>>[1]) =>
        implementation.batchGesture<TRow>(
          () => onRowEdit(row, patch),
          history().history.record
        )?.([{ row, rowId: rowKey(row), patch }])),
    onBatchEdit: implementation.batchGesture(
      featureOptions.onBatchEdit as BatchEditHandler<TRow> | undefined,
      history().history.record
    ),
  };
}

/** The live find state, when the feature is composed. */
function findStateFor<TRow>(options: {
  readonly implementation: FindInTableImplementation | undefined;
  readonly enabled: boolean;
  readonly table: DataTable<TRow>;
  readonly urlAdapter: ReturnType<typeof urlAdapterFor>;
  readonly urlSync: boolean;
  readonly urlKey: string | undefined;
  readonly rows: Signal<readonly TRow[]>;
  readonly injector: Injector;
}): Signal<FindInTableState> | undefined {
  const { implementation, table } = options;
  if (!options.enabled || !implementation) return undefined;
  return implementation.state<TRow>({
    rows: options.rows,
    columns: table.columns,
    firstRowIndex: computed(() => table.windowStart()),
    urlAdapter: options.urlAdapter,
    urlSync: options.urlSync,
    urlKey: options.urlKey,
    injector: options.injector,
  });
}

/** Shortcut, scroll and grid focus for a composed find bar. */
function wireFindChrome<TRow>(options: {
  readonly implementation: FindInTableImplementation | undefined;
  readonly find: Signal<FindInTableState> | undefined;
  readonly grid: GridFocus<TRow> | undefined;
  readonly root: () => HTMLElement | null;
  readonly injector: Injector;
}): void {
  const { implementation, find, grid, injector } = options;
  if (!find || !implementation) return;
  const current = computed(() => find().current);
  implementation.shortcut({
    root: options.root,
    openBar: computed(() => find().openBar),
    injector,
  });
  implementation.scroll({
    root: options.root,
    current,
    // While the query is typed the grid leaves focus in the find box.
    enabled: computed(() => grid === undefined || find().walk === 0),
    injector,
  });
  if (!grid) return;
  implementation.focus({
    find,
    focusCell: grid.focusCell,
    trackFocus: grid.trackFocus,
    selectRange: grid.selectRange,
    enabled: grid.enabled,
    injector,
  });
}

/** Ask a flat virtual window to render the current match. */
function scrollFindWindow<TRow>(options: {
  readonly implementation: FindInTableImplementation | undefined;
  readonly find: Signal<FindInTableState> | undefined;
  readonly rows: Signal<readonly TRow[]>;
  readonly firstRowIndex: Signal<number>;
  readonly scrollToIndex: () => ((index: number) => void) | undefined;
  readonly injector: Injector;
}): void {
  const { implementation, find } = options;
  if (!find || !implementation) return;
  implementation.windowScroll({
    current: computed(() => find().current),
    rows: options.rows,
    firstRowIndex: options.firstRowIndex,
    scrollToIndex: options.scrollToIndex,
    injector: options.injector,
  });
}

/**
 * Host-owned row mutations, while row actions wire an add, duplicate or
 * delete handler.
 */
function rowMutationsFor<TRow>(
  resources: FeatureResources,
  options: Readonly<Record<string, unknown>>,
  labels: Signal<Required<TableLabels>>
): Signal<RowMutationsState<TRow>> | undefined {
  const { onAddRow, onDuplicateRow, onDeleteRow, confirmDeleteRow } = options;
  if (
    onAddRow === undefined &&
    onDuplicateRow === undefined &&
    onDeleteRow === undefined
  ) {
    return undefined;
  }
  return resources.use(
    "mutations",
    [onAddRow, onDuplicateRow, onDeleteRow, confirmDeleteRow],
    (injector) =>
      injectRowMutations<TRow>(
        computed(() => ({
          onAddRow: onAddRow as (() => unknown) | undefined,
          onDuplicateRow: onDuplicateRow as
            ((row: TRow) => unknown) | undefined,
          onDeleteRow: onDeleteRow as ((row: TRow) => unknown) | undefined,
          confirmDeleteRow: confirmDeleteRow as boolean | undefined,
          labels: labels(),
        })),
        { injector: injector }
      )
  );
}

/** The find bar's slot props, while find is composed. */
function findBarFor(
  find: Signal<FindInTableState> | undefined,
  labels: Signal<TableLabels>
): Signal<FindBarProps> | undefined {
  if (!find) return undefined;
  return computed(() => ({ find: find(), labels: labels() }));
}

/** Cell attributes, with find marks when the grid is not painting them. */
function cellAttrsWithFind<TRow>(
  table: DataTable<TRow>,
  grid: GridFocus<TRow> | undefined,
  find: Signal<FindInTableState> | undefined,
  implementation: FindInTableImplementation | undefined
): (column: ColumnDef<TRow>, index: number, col: number) => Attrs {
  return (column, index, col) => {
    if (grid) return grid.cellAttrs(column, index, col);
    const base = table.cellAttrs(column);
    const state = find?.();
    if (!state?.open || !implementation) return base;
    return implementation.markAttrs(base, state, {
      row: table.windowStart() + index,
      col,
    });
  };
}

/**
 * What the compatibility shell renders once its inputs have arrived.
 * Structural fields come from {@link TableSurfaceView}.
 *
 * @public
 */
export interface TableView<TRow> extends TableSurfaceView<TRow> {
  /**
   * The empty view stands under the header, in the place of the rows: the
   * columns' filters are in the header and one of them, or the search, matched
   * nothing. The table's `bodyRegion` is `"empty"` then too.
   */
  readonly emptyUnderHeader?: Signal<boolean>;
  /** A host template or component replacing the resolved row actions. */
  readonly renderRowActions: Signal<RowActionsRenderer<TRow> | undefined>;
  /** The host's live changed-cell marks, shared by cells and card values. */
  readonly isCellFlashing: (rowId: string, columnKey: string) => boolean;
  /** The find bar's props, when `findInTable()` is composed. */
  readonly findBar: Signal<FindBarProps> | undefined;
  /** Props for the command-palette slot, when a feature fills it. */
  readonly commandPalette: Signal<CommandPaletteInjectOptions> | undefined;
  /** Props for the context-menu slot, when a feature fills it. */
  readonly contextMenu:
    | Signal<
        TableContextMenuOptions<TRow> & {
          readonly children: (
            regionProps: Record<string, unknown>
          ) => undefined;
        }
      >
    | undefined;
  /** A row's place among the rows as drawn, given its window index. */
  readonly drawnIndex: (index: number, rowId: string) => number;
  /** The rows in the order they are drawn. */
  readonly drawnRows: Signal<readonly TRow[]>;
  /**
   * A cell's attributes, with find's match marks when the grid is not
   * painting them itself.
   */
  readonly markedCellAttrs: (
    column: ColumnDef<TRow>,
    index: number,
    col: number,
    rowId?: string
  ) => Attrs;
  /** The filters, when a filters feature is composed. */
  readonly filters: FiltersView | undefined;
  /** The selection bar's props, when bulk actions are composed. */
  readonly bulkBar: Signal<BulkBarSlotProps<SelectionState>> | undefined;
  /** The actions column's list, absent while hidden or empty. */
  readonly rowActions: Signal<RowAction<TRow>[] | undefined>;
  /** A strip of buttons, or a menu. */
  readonly rowActionsLayout: RowActionsLayout | undefined;
  /** The toolbar sort select's options; empty while the select is hidden. */
  readonly sortSelect: Signal<readonly SortByOption[]>;
  /**
   * The toolbar element's style and measuring ref: it parks at `stickyTop`
   * while it pins with a sticky header. Kits bind it with `[adaptAttrs]`.
   */
  readonly toolbarAttrs: Signal<Attrs>;
  /** Host-owned row additions and mutations, when row actions wire any. */
  readonly rowMutations: Signal<RowMutationsState<TRow>> | undefined;
  /** Asks before an action that declares a `confirm`. */
  readonly confirm: ConfirmHandler;
  /**
   * The id selection uses for a row. A composed `selection({ getId })`
   * supplies it; otherwise it is the table row key.
   */
  readonly selectionRowId: (row: TRow) => string;
  /** What every toolbar entry receives: the labels. */
  readonly toolbarEntry: Signal<ToolbarEntrySlotProps>;
  /** The batch-edit bar's props, when batch editing is composed. */
  readonly batchBar: Signal<BatchEditBarProps<TRow> | undefined> | undefined;
}

/** The print listener the row window publishes beside its virtualizers. */
interface WindowPrint {
  readonly observePrint?: typeof observeTablePrint;
}

/** Whether a table's features declare filters, in the panel or in the header. */
function declaresFilters(options: {
  readonly filters?: unknown;
  readonly headerFilters?: unknown;
}): boolean {
  return Array.isArray(options.filters) || options.headerFilters === true;
}

/** The bulk actions a table's features declare, when they declare a list. */
function bulkActionsOf(declared: unknown): BulkAction[] | undefined {
  return Array.isArray(declared) ? (declared as BulkAction[]) : undefined;
}

/**
 * Shared Angular table inputs, outputs and feature lifecycle. Native adapter
 * templates supply the controls and desktop/mobile scroll surfaces.
 *
 * @public
 */
@Directive({})
export abstract class AdaptDataTableShell<TRow> implements OnInit {
  /**
   * Every row; the table searches, sorts and pages them itself. The host owns
   * the array.
   */
  readonly data = input<readonly TRow[]>();
  /**
   * A prebuilt source in place of `data`: `injectServerData`'s for rows a
   * server pages, sorts and filters, `injectQuerySource`'s, or any
   * `TableSource`. Replacements and signal updates stay live.
   */
  readonly source = input<Signal<TableSource<TRow>> | TableSource<TRow>>();
  /**
   * Told of each committed change to page, page size, search, sort and
   * filters of a table over `data`, never of the mount. The table keeps
   * processing `data`.
   */
  readonly onViewChange = input<TableQueryHandler>();
  /** The rows of `data` are still loading. */
  readonly loading = input<boolean>();
  /** A failure to show. */
  readonly error = input<Error | null>();
  /** The columns in order, and header groups over them. */
  readonly columns = input.required<readonly ColumnInput<TRow>[]>();
  /** A row's stable id. */
  readonly rowKey = input.required<(row: TRow) => string>();
  /** The table's accessible name. Defaults to the `table` label. */
  readonly tableLabel = input<string>();
  /**
   * Text direction. An explicit value wins. Otherwise a kit may supply its
   * library's direction. With neither, the table stays left to right.
   */
  readonly dir = input<Direction>();
  /** Show the phone layout whatever the viewport. */
  readonly forceMobile = input<boolean>();
  /** Keep the desktop header in view while the table or the page scrolls. */
  readonly stickyHeader = input(false);
  /**
   * Top inset in px for a header that sticks to the page, such as the height
   * of an app bar it must clear. Inside a scroll box the header sticks at 0.
   */
  readonly stickyTop = input(0);
  /** Scroll back to the table when search, sort, filters or the page change. Defaults to true. */
  readonly scrollToTopOnChange = input(true);
  /** Extra gap below sticky chrome when scrolling back. Defaults to 8. */
  readonly scrollTopGap = input(8);
  /**
   * Keep the toolbar (search, page size) sticky with the header.
   * Defaults to `stickyHeader` on page-scroll tables; pass `false` to
   * let the toolbar scroll away. Has no effect when the table already
   * scrolls in a box (`maxHeight`): the toolbar already sits outside that
   * scroller.
   */
  readonly stickyToolbar = input<boolean>();
  /**
   * Viewport width, in pixels, at or below which the table shows cards.
   * Read when the table is created.
   */
  readonly mobileBreakpoint = input<number>();
  /** Classes for mobile-card and row-action parts. */
  readonly classNames = input<DataTableClassNames>({});
  /** Replace a card's fields while preserving its interactive shell. */
  readonly renderCard = input<MobileCardRenderer<TRow>>();
  /** Replace row actions on desktop and cards with a template or component. */
  readonly renderRowActions = input<RowActionsRenderer<TRow>>();
  /** Activate a row by clicking its body, Enter or Space. */
  readonly onRowClick = input<(row: TRow) => void>();
  /**
   * Called after the table clears its filters (chips, drawer, no-results
   * view). The table always performs the clear itself.
   */
  readonly onClearFilters = input<() => void>();
  /** Called with the rows the table holds whenever they change, first load included. */
  readonly onRowsChange = input<(rows: readonly TRow[]) => void>();
  /** Called when the pointer enters a desktop row, to warm what a click would load. */
  readonly prefetch = input<(row: TRow) => void>();
  /** Live changed-cell reader, such as `injectChangedCellFlash().isFlashing`. */
  readonly isCellFlashing =
    input<(rowId: string, columnKey: string) => boolean>();
  /** Translated labels, merged over the English defaults. */
  readonly labels = input<TableLabels>();
  /**
   * Active locale for columns that read by `i18n` path: the cells, filter
   * choices, search and sort all read that locale's field.
   */
  readonly locale = input<string>();
  /** The search box's placeholder. Defaults to the `searchPlaceholder` label. */
  readonly searchPlaceholder = input<string>();
  /**
   * Draw the search box. On by default; a nested table turns it off, since a
   * second search box inside a row reads as chrome rather than as a feature.
   */
  readonly searchable = input(true);
  /**
   * Draw the built-in pager. `false` leaves it out while the table keeps
   * paging the same source, so the app can draw its own pager.
   */
  readonly pager = input(true);
  /**
   * How long the search box waits after the last keystroke before it
   * searches, in milliseconds. Read when the table is created.
   */
  readonly searchDebounceMs = input<number>();
  /**
   * One value per column for a summary row under the body — `aggregate`
   * builds one. A column's `footer` renders its value; without either, no
   * summary row is drawn.
   */
  readonly summaryRow = input<SummaryRowFn<TRow>>();
  /** Choose URL state or this table's retained private state. */
  readonly urlSync = input(true);
  /** Namespace for this table's URL params. */
  readonly urlKey = input<string>();
  /** View-state defaults while the selected backend is silent. */
  readonly defaults = input<
    Partial<TableQueryParams> & { extra?: ExtraFilters }
  >();
  /**
   * Pagination mode. Defaults to `"auto"` (phone → infinite). Pass
   * `"infinite"` with `virtualize` so the body windows.
   */
  readonly paginationMode = input<PaginationMode>();
  /**
   * Cap the table body's height; the body scrolls inside the box and a
   * composed `virtualize` tracks the box instead of the page.
   */
  readonly maxHeight = input<number | string>();
  /**
   * How many placeholder rows the first-load skeleton draws. Absent, the
   * page size.
   */
  readonly skeletonRows = input<number>();
  /** Which edge a projected side panel sits on. */
  readonly sidePanelSide = input<SidePanelSide>("end");
  /**
   * The sort select's options. Setting them shows the select on desktop too;
   * without them, only the card layout shows it, with the columns' options.
   */
  readonly sortByOptions = input<readonly SortByOption[]>();
  /**
   * The live features this table composes, such as `columnMenu()`. Replacing
   * the list updates options, slots and mounted behavior.
   */
  readonly features = input<
    readonly AdaptTableFeature[],
    readonly FeatureListEntry<AdaptTableFeature>[]
  >([], { transform: flattenFeatures });
  /** Optional conversation props drawn by a composed assistant feature. */
  readonly assistant = input<TableAssistantProps>();
  /** The column layout, to control it. */
  readonly columnLayout = input<ColumnLayoutState>();
  /** The layout an uncontrolled table starts from. Read once. */
  readonly defaultColumnLayout = input<Partial<ColumnLayoutState>>();
  /**
   * Animate rows and cards as they mount. Off by default. Skipped when the
   * reader prefers reduced motion.
   */
  readonly animate = input(false);
  /** Controlled row density. Omit to use the composed chooser's state. */
  readonly density = input<TableDensity>();
  /** The density an uncontrolled table starts at. Read once. Defaults to comfortable. */
  readonly defaultDensity = input<TableDensity>();
  /** Every density request; a controlled table waits for its density input. */
  readonly densityChange = output<TableDensity>();
  /**
   * Asks before an action that declares a `confirm`. Defaults to the
   * browser's `confirm`. Each request reads the current handler.
   */
  readonly confirm = input<ConfirmHandler>();
  /** Every column-layout change. */
  readonly columnLayoutChange = output<ColumnLayoutState>();

  /**
   * Cell templates the host declares inside the table's element.
   *
   * @internal
   */
  protected readonly cellTemplates = contentChildren(AdaptCellTemplate);
  /**
   * The table and chrome for the current feature composition.
   *
   * @internal
   */
  protected readonly view = signal<TableView<TRow> | undefined>(undefined);
  /** A host template rendered between the rows and the pager. */
  readonly tableFooter = contentChild<TemplateRef<unknown>>("tableFooter");
  /**
   * A host template drawn in the middle of the toolbar: after search and the
   * sort select, before the Filters button.
   */
  readonly toolbar = contentChild<TemplateRef<unknown>>("toolbar");
  /** A host template drawn at the start of the toolbar, ahead of search. */
  readonly toolbarStart = contentChild<TemplateRef<unknown>>("toolbarStart");
  /** A host template drawn at the end of the toolbar, after every control. */
  readonly toolbarEnd = contentChild<TemplateRef<unknown>>("toolbarEnd");
  /** A host template drawn in place of the first-load skeleton. */
  readonly loadingView = contentChild<TemplateRef<unknown>>("loading");
  /**
   * A host template drawn in place of the kit's failed load. It is handed the
   * error, the retry the source can perform, and whether one is on its way.
   */
  readonly errorView = contentChild<TemplateRef<TableErrorContext>>("error");
  /**
   * A host template drawn when there are no rows. It is handed whether a
   * search or a filter hid them, and what clears both.
   */
  readonly emptyView = contentChild<TemplateRef<TableEmptyContext>>("empty");
  /** A host template rendered beside the body. */
  readonly sidePanel = contentChild<TemplateRef<unknown>>("sidePanel");
  /** The feature panel, stamped only while it is open. */
  private readonly featureSidePanelTpl =
    viewChild<TemplateRef<unknown>>("featureSidePanel");
  /** The side-panel slot. @internal */
  protected readonly sidePanelSlot = SIDE_PANEL;
  /** A pending feature-owned approval, drawn only by its composed kit slot. */
  protected readonly agentApprovalSlot = AGENT_APPROVAL;
  protected readonly tableAssistantSlot = TABLE_ASSISTANT;
  protected readonly agentApprovalProps = computed((): AgentApprovalProps => ({
    pending:
      this.view()?.table.featureState.get(AGENT_APPROVAL_STATE)() ?? null,
    labels: this.view()?.table.labels(),
  }));
  /** The status-bar slot. @internal */
  protected readonly statusBarSlot = STATUS_BAR;
  /** The feature's panel options, read live so a controlled `open` updates. */
  private readonly liveSidePanel = computed(
    () =>
      featureOptionsOf(tableFeaturesOf(this.injector, this.activeFeatures()))
        .sidePanel as SidePanelOptions | undefined
  );
  /** Whether a feature brings a side panel, open or not. @internal */
  protected readonly hasSidePanel = computed(
    () => this.liveSidePanel() !== undefined
  );
  /** Which edge the docked panel sits on. */
  protected readonly dockedSide: Signal<SidePanelSide> = computed(
    () => this.liveSidePanel()?.side ?? this.sidePanelSide()
  );
  /**
   * The feature panel while it is open; otherwise the host's projected
   * template.
   */
  protected readonly dockedPanel = computed(() => {
    const options = this.liveSidePanel();
    if (options?.open != null) return this.featureSidePanelTpl();
    return this.sidePanel();
  });
  /** Props for the live panel, only while a feature panel is open. */
  protected readonly sidePanelProps = computed(() => {
    const options = this.liveSidePanel();
    if (options?.open == null) return undefined;
    return {
      panels: options.panels,
      openPanel: options.open,
      onOpenPanel: (key: string) => {
        options.onOpenChange(key);
      },
      onClose: () => {
        options.onOpenChange(null);
      },
      side: options.side ?? this.sidePanelSide(),
      labels: this.labels(),
    };
  });
  /** The composed features that cannot run, each with what to tell the reader. */
  private readonly featureNotices = computed(() => {
    const view = this.view();
    return view
      ? featureNoticesOf(view, featureOptionsOf(this.features()))
      : [];
  });
  /** Props for the status strip, while a feature fills it. */
  protected readonly statusBarProps = computed(() => {
    const view = this.view();
    if (!view?.table.hasSlot(STATUS_BAR)) return undefined;
    return statusBarSlotProps(
      view,
      featureOptionsOf(this.activeFeatures()),
      this.featureNotices()
    );
  });
  /**
   * Whether the empty table is empty because nothing matched.
   *
   * @internal
   */
  protected readonly noResults = computed(
    () => this.view()?.table.emptyVariant() === "noResults"
  );
  /**
   * Whether the empty view stands under a header that stays.
   *
   * @internal
   */
  protected readonly emptyUnderHeader = computed(
    () => this.view()?.emptyUnderHeader?.() ?? false
  );
  /**
   * The body region the template draws. A table that keeps its header over the
   * empty view stays the desktop table, so the header, its open filter and the
   * focus in it stay the same elements.
   *
   * @internal
   */
  protected readonly drawnRegion = computed(() =>
    this.emptyUnderHeader() ? "desktop" : this.view()?.table.bodyRegion()
  );

  /** The Columns menu's slot. @internal */
  protected readonly columnMenuSlot = COLUMN_MENU;
  /** The filter slots. @internal */
  protected readonly filterSlots = {
    form: FILTERS_FORM,
    popover: FILTER_POPOVER,
    drawer: FILTER_DRAWER,
    chips: ACTIVE_FILTER_CHIPS,
    header: FILTER_HEADER,
  };
  /** The saved-views slot. @internal */
  protected readonly savedViewsSlot = SAVED_VIEWS;
  /** The toolbar extras' slot. @internal */
  protected readonly toolbarExtrasSlot = TOOLBAR_EXTRAS;
  /** The selection bar's slot. @internal */
  protected readonly bulkBarSlot = BULK_BAR;
  /** The batch-edit bar's slot. @internal */
  protected readonly batchEditBarSlot = BATCH_EDIT_BAR;
  /** The grouping strip's slot. @internal */
  protected readonly groupingPanelSlot = GROUPING_PANEL;
  /** The find bar's slot. @internal */
  protected readonly findBarSlot = FIND_BAR;
  /** The command palette slot. @internal */
  protected readonly commandPaletteSlot = COMMAND_PALETTE_LIVE;
  /** The context menu slot. @internal */
  protected readonly contextMenuSlot = CONTEXT_MENU_LIVE;
  private readonly contextMenuRegion = inject(ADAPTTABLE_CONTEXT_MENU);
  /** Where a host view mode's body is published for the side-panel layout. */
  private readonly viewBodySlot = inject(ADAPTTABLE_VIEW_BODY, {
    optional: true,
  });
  /** The row-reorder announcer slot. @internal */
  protected readonly reorderAnnouncerSlot = ROW_REORDER_ANNOUNCER;
  /** The Filters button's glyph. @internal */
  protected readonly filtersIcon = FILTERS_ICON;
  /** The search box's glyph. @internal */
  protected readonly searchIcon = SEARCH_ICON;
  /**
   * The desktop body, when rendered — owns the scroll box virtualization
   * tracks.
   *
   * @internal
   */
  protected readonly desktopTable =
    viewChild<DataTableSurface>("desktopSurface");
  /** The phone card list, when rendered — the scroll box on phones. @internal */
  protected readonly mobileCards = viewChild<DataTableSurface>("mobileSurface");
  private readonly filtersForm = viewChild<TemplateRef<unknown>>("filtersForm");
  private readonly filtersTrigger =
    viewChild<TemplateRef<unknown>>("filtersTrigger");
  private scrollToGridRow: ((rowIndex: number) => void) | undefined;
  private readonly injector = inject(Injector);
  private readonly hostDocument = inject(DOCUMENT);
  private readonly pendingTasks = inject(PendingTasks);
  private readonly reducedMotion = injectPrefersReducedMotion();
  private readonly root = viewChild<ElementRef<HTMLElement>>("root");
  private readonly nativePrinting = signal(false);
  /**
   * Angular created this table in the browser. `false` on the server, and
   * for a table adopting the server's markup: its element already holds
   * that markup when the table is constructed.
   */
  private readonly mountedInBrowser = createdInBrowser(
    onBrowser(this.injector),
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
  );
  /** The window feature, once its code has loaded. */
  private readonly loadedWindow = signal<AdaptTableFeature | undefined>(
    undefined
  );
  /**
   * The loaded window feature while the table still windows by itself. An
   * effect writes it, so the feature list the source is built from never
   * reads the row count that decides it.
   */
  private readonly appliedWindow = signal<AdaptTableFeature | undefined>(
    undefined
  );
  /** The window's code did not load, so the table draws every row. */
  private readonly windowFailed = signal(false);
  /** Reads the live source and models, once the table is assembled. */
  private readonly windowFacts = signal<(() => WindowFacts) | undefined>(
    undefined
  );
  /**
   * Whether this table windows without a composed `virtualize`. A provided
   * or composed `virtualize` feature is the host's choice, either way.
   */
  private readonly needsDefaultWindow = computed(() => {
    const host = tableFeaturesOf(this.injector, this.features());
    if (host.some((feature) => feature.id === "virtualize")) return false;
    const facts = this.windowFacts()?.();
    return facts !== undefined && wantsDefaultWindow(facts);
  });
  /**
   * The host's features, plus the window feature once it has loaded for a
   * table that windows by itself.
   */
  private readonly activeFeatures = computed(
    (): readonly AdaptTableFeature[] => {
      const host = this.features();
      const window = this.appliedWindow();
      return window === undefined ? host : [...host, window];
    }
  );
  /**
   * What the body draws until the automatic window has a slice: the first
   * screenful for a table mounted in the browser, every row for the server
   * and for a table adopting the server's markup. `undefined` when the
   * table does not window by itself, or the window's code did not load.
   */
  private readonly awaitedWindow = computed((): AwaitedWindow | undefined => {
    if (!this.needsDefaultWindow() || this.windowFailed()) return undefined;
    return this.mountedInBrowser ? "screenful" : "every";
  });
  /** A grid row asked for while the window that can scroll to it loads. */
  private readonly awaitedGridRow = signal<number | undefined>(undefined);
  /** Skips a repeat entrance when the row count and layout have not changed. */
  private staggerGeneration = "";
  /** Labels for the kit library's locale, once loaded. */
  private readonly libraryLabels = signal<
    | { readonly locale: string; readonly labels: TableLabels | undefined }
    | undefined
  >(undefined);

  /** Ctrl/Cmd+X and the menu's Cut, after the clipboard write succeeds. */
  private cutSelection(range: CellRange): void {
    const cut = featureOptionsOf(
      tableFeaturesOf(this.injector, this.activeFeatures())
    ).onCellCut as ((range: CellRange) => void) | undefined;
    cut?.(range);
  }

  /**
   * The sticky toolbar: core's rule decides whether it pins, its measured
   * height pushes a sticky header below it, and it is measured again when
   * it resizes while pinned.
   */
  private stickyToolbarLayout(injector: Injector): {
    readonly attrs: Signal<Attrs>;
    readonly headerTop: Signal<number>;
  } {
    const pinned = computed(() =>
      resolveStickyToolbar(
        this.stickyHeader(),
        this.stickyToolbar(),
        this.maxHeight() != null
      )
    );
    const height = signal(0);
    // The server has no layout: it renders the pinned style and measures
    // nothing, and the browser measures once it takes over.
    const browser = onBrowser(injector);
    let element: HTMLElement | null = null;
    let observer: ResizeObserver | undefined;
    const measure = (): void => {
      height.set(
        browser && element && untracked(pinned)
          ? measuredToolbarHeight(element)
          : 0
      );
    };
    const release = (): void => {
      observer?.disconnect();
      observer = undefined;
    };
    // Only a pinned toolbar pushes the header down, so only one is watched.
    const watch = (): void => {
      release();
      measure();
      if (!browser || !element || !untracked(pinned)) return;
      if (typeof ResizeObserver === "undefined") return;
      observer = new ResizeObserver(measure);
      observer.observe(element);
    };
    const ref = (next: HTMLElement | null): void => {
      element = next;
      watch();
    };
    effect(
      () => {
        pinned();
        untracked(watch);
      },
      { injector }
    );
    injector.get(DestroyRef).onDestroy(release);
    return {
      attrs: computed((): Attrs => ({
        style: stickyToolbarStyle(pinned(), this.stickyTop()),
        ref,
      })),
      headerTop: computed(() =>
        stickyHeaderOffset(pinned(), this.stickyTop(), height())
      ),
    };
  }

  /** A right-click inside the table. */
  protected onMenuContext(event: MouseEvent): void {
    this.contextMenuRegion()?.onContextMenu(event);
  }

  /** Shift+F10 or the menu key inside the table. */
  protected onMenuKey(event: KeyboardEvent): void {
    this.contextMenuRegion()?.onKeyDown(event);
  }

  /** A touch press inside the table. */
  protected onMenuPointerDown(event: PointerEvent): void {
    this.contextMenuRegion()?.onPointerDown(event);
  }

  /** A finger moving inside the table. */
  protected onMenuPointerMove(event: PointerEvent): void {
    this.contextMenuRegion()?.onPointerMove(event);
  }

  /** The finger lifted. */
  protected onMenuPointerUp(): void {
    this.contextMenuRegion()?.onPointerUp();
  }

  /** The browser took the pointer. */
  protected onMenuPointerCancel(): void {
    this.contextMenuRegion()?.onPointerCancel();
  }

  /** The phone sort select: a column, or none. */
  protected sortBy(event: Event | string): void {
    const table = this.view();
    if (table === undefined) return;
    const value =
      typeof event === "string"
        ? event
        : (event.target as HTMLSelectElement).value;
    table.table
      .source()
      .setSort(
        value === "" ? undefined : value,
        table.table.sortDir() ?? "asc"
      );
  }

  /** Reverse the current phone sort while preserving its selected column. */
  protected sortDirection(): void {
    const table = this.view()?.table;
    if (!table?.sortBy()) return;
    table
      .source()
      .setSort(table.sortBy(), table.sortDir() === "desc" ? "asc" : "desc");
  }

  constructor() {
    mountForcedColorsStyles(() =>
      tableFeaturesOf(this.injector, this.activeFeatures())
    );
    const browser = onBrowser(this.injector);
    // Requested as soon as the rows are counted, before they are drawn.
    effect((onCleanup) => {
      if (
        !browser ||
        !this.needsDefaultWindow() ||
        this.loadedWindow() !== undefined ||
        this.windowFailed()
      )
        return;
      let live = true;
      onCleanup(() => {
        live = false;
      });
      void loadDefaultWindow().then((feature) => {
        if (!live) return;
        if (feature === undefined) {
          this.awaitedGridRow.set(undefined);
          this.windowFailed.set(true);
        } else {
          this.loadedWindow.set(feature);
        }
      });
    });
    effect(() => {
      this.appliedWindow.set(
        this.needsDefaultWindow() ? this.loadedWindow() : undefined
      );
    });
    const printView = inject(ChangeDetectorRef);
    // A print that starts before the window's code arrives holds every row.
    afterRenderEffect((cleanup) => {
      if (
        this.awaitedWindow() !== "screenful" ||
        this.appliedWindow() !== undefined
      )
        return;
      const owner = this.root()?.nativeElement.ownerDocument.defaultView;
      if (!owner) return;
      cleanup(
        observeAwaitedPrint(owner, (printing) => {
          this.nativePrinting.set(printing);
          printView.detectChanges();
        })
      );
    });
    afterRenderEffect((cleanup) => {
      const declarations = tableFeaturesOf(
        this.injector,
        this.activeFeatures()
      );
      const observePrint = (
        featureImplementation(
          declarations,
          FEATURE_IMPLEMENTATIONS.virtualize
        ) as WindowPrint | undefined
      )?.observePrint;
      const owner = this.root()?.nativeElement.ownerDocument.defaultView;
      if (!owner || !observePrint) return;
      const features = featureOptionsOf(declarations);
      if (features.virtualize !== true && features.virtualizeColumns !== true)
        return;
      cleanup(
        observePrint(
          owner,
          () =>
            this.mobileCards()?.scrollElement() ??
            this.desktopTable()?.scrollElement() ??
            null,
          (printing) => {
            this.nativePrinting.set(printing);
            printView.detectChanges();
          }
        )
      );
    });
    // Only the library locale's language is fetched, and only when neither
    // the kit nor the host supplies labels.
    effect((onCleanup) => {
      const kit = this.kitEnvironment();
      if (kit.labels !== undefined || this.labels() !== undefined) return;
      const locale = kit.locale;
      if (locale === undefined) return;
      // The composed features that bring strings of their own, such as the
      // assistant, load theirs in the same step as the table's.
      const featureLabels = featureLocaleLabelsOf(
        tableFeaturesOf(this.injector, this.activeFeatures())
      );
      let current = true;
      onCleanup(() => {
        current = false;
      });
      // A pending task holds server rendering until the language arrives, so
      // the page is serialized in it rather than in English.
      // A language that fails to load keeps the current copy and still
      // settles the task, so server rendering does not wait on it.
      this.pendingTasks.run(async () => {
        try {
          // The catalog loads with the first table that names a locale.
          const { loadTableLabels } =
            await import("@adapttable/i18n/table-labels");
          const labels = await loadTableLabels(locale, featureLabels);
          if (current) this.libraryLabels.set({ locale, labels });
        } catch (error: unknown) {
          reportFailure(`labels for "${locale}" did not load`, error);
        }
      });
    });
    // The root names the features that cannot run, with or without a strip.
    afterRenderEffect(() => {
      applyFeatureNoticesAttribute(
        this.root()?.nativeElement ?? null,
        this.featureNotices()
      );
    });
    afterRenderEffect(() => {
      const current = this.view();
      const rows = current?.table.source().rows.length ?? 0;
      const mobile = current?.table.isMobile() ?? false;
      const enabled = this.animate();
      const reduced = this.reducedMotion();
      // Motion off or reduced: nothing plays, so nothing is looked up.
      if (!enabled || reduced) {
        this.staggerGeneration = `${enabled}:${reduced}:${rows}:${mobile ? 1 : 0}`;
        return;
      }
      const root = this.root()?.nativeElement;
      const marked = root?.querySelectorAll(MOUNT_STAGGER.selector).length ?? 0;
      const generation = `${enabled}:${reduced}:${rows}:${mobile ? 1 : 0}:${marked}`;
      if (!root || marked === 0 || generation === this.staggerGeneration)
        return;
      this.staggerGeneration = generation;
      staggerMounted({ root, enabled, reduced, rows, mobile });
    });
  }

  ngOnInit(): void {
    // One store per table: every part created below keeps its state in it.
    const tableInjector = Injector.create({
      providers: [{ provide: TABLE_STORE, useValue: createTableStore() }],
      parent: this.injector,
    });
    // It lives as long as the table, so what its parts register to run on
    // destroy runs when the table goes.
    this.injector.get(DestroyRef).onDestroy(() => tableInjector.destroy());
    const resources = createFeatureResources(tableInjector);
    const features = computed(
      () => tableFeaturesOf(this.injector, this.activeFeatures()),
      {
        equal: sameItems,
      }
    );
    const inScrollBox = computed(() => this.maxHeight() != null);
    const configuration = computed(() => ({
      features: features(),
      inScrollBox: inScrollBox(),
      urlSync: this.urlSync(),
      urlKey: this.urlKey(),
    }));
    let previous = configuration();
    const assemble = (current: readonly AdaptTableFeature[]): void => {
      resources.reconcile(() => {
        this.assembleTable(current, resources);
      });
    };
    untracked(() => {
      assemble(previous.features);
    });
    effect(
      () => {
        const current = configuration();
        if (current === previous) return;
        previous = current;
        untracked(() => {
          assemble(current.features);
        });
      },
      { injector: this.injector }
    );
  }

  /**
   * The height the first screenful fills: a `maxHeight` box given in pixels,
   * else the browser window. `undefined` leaves core's own height.
   */
  private firstScreenfulHeight(): number | undefined {
    const box = this.maxHeight();
    if (typeof box === "number") return box;
    const height = this.hostDocument.defaultView?.innerHeight;
    return height === undefined || height <= 0 ? undefined : height;
  }

  /**
   * The kit's library settings. The binding calls this while resolving
   * direction, labels, locale and density, so overrides must read signals
   * here rather than inject.
   */
  protected kitEnvironment(): KitEnvironment {
    return {};
  }

  /** The rows' selection, once per table; it reads the live options. */
  private rowSelection(
    resources: FeatureResources,
    options: Signal<ReturnType<typeof featureOptionsOf>>,
    source: Signal<TableSource<TRow>>,
    labels: Signal<TableLabels | undefined>
  ): RowSelection {
    return resources.use("selection", [], (injector) =>
      injectSelection<TRow>({
        rows: computed(() => source().rows),
        rowKey: (row) => {
          const getId = options().selectionGetId as
            ((row: TRow) => string) | undefined;
          return (getId ?? this.rowKey())(row);
        },
        selectedIds: computed(() => {
          const ids = options().selectedIds as
            MaybeSignalOptional<readonly string[]> | undefined;
          return ids === undefined ? undefined : readMaybe(ids);
        }),
        defaultSelectedIds: options().defaultSelectedIds as
          readonly string[] | undefined,
        onSelectionChange: (ids) => {
          const change = options().onSelectionChange as
            ((ids: string[]) => void) | undefined;
          change?.(ids);
        },
        labels,
        acrossPages: computed(
          () => sourceCapabilities(source()).selectAcrossPages
        ),
        resetKey: computed(() => selectionResetKey(source())),
        injector,
      })
    );
  }

  /** Say in development that a column layout was passed and nothing applies it. */
  private noticeUnappliedLayout(
    resources: FeatureResources,
    applied: () => boolean
  ): void {
    if (!ngDevMode) return;
    resources.use("unapplied-layout-notice", [], (injector) =>
      effect(
        () => {
          const passed = this.columnLayout() ?? this.defaultColumnLayout();
          if (!applied()) warnUnappliedColumnLayout(passed);
        },
        { injector }
      )
    );
  }

  /** The host's labels over the kit library's, with the search box's hint. */
  private ownLabels(): TableLabels | undefined {
    const placeholder = this.searchPlaceholder();
    const environment = this.kitEnvironment();
    const loaded = this.libraryLabels();
    const kit =
      environment.labels ??
      (loaded !== undefined && loaded.locale === environment.locale
        ? loaded.labels
        : undefined);
    const own = this.labels();
    const merged =
      own === undefined && kit === undefined ? undefined : { ...kit, ...own };
    return placeholder === undefined
      ? merged
      : { ...merged, searchPlaceholder: placeholder };
  }

  /** Compose current chrome while retaining each unchanged controller scope. */
  private assembleTable(
    features: readonly AdaptTableFeature[],
    resources: FeatureResources
  ): void {
    const labels = computed(() => this.ownLabels());
    const liveFeatures = resources.use("features", [], () =>
      computed(() => tableFeaturesOf(this.injector, this.activeFeatures()))
    );
    const liveOptions = resources.use("options", [], () =>
      computed(() => featureOptionsOf(liveFeatures()))
    );
    const featureOptions = liveOptions();
    if (ngDevMode) warnMissingCode(features, featureOptions);
    const lasting = lastingOptions(
      featureOptions,
      liveOptions,
      resources.use("lasting-options", [], () => new Map<string, unknown>())
    );
    // A feature's code arrives with the feature: a table that composes none
    // of these never reaches their implementations.
    const editHistoryCode = featureImplementation(
      features,
      FEATURE_IMPLEMENTATIONS.editHistory
    );
    const findCode = featureImplementation(
      features,
      FEATURE_IMPLEMENTATIONS.findInTable
    );
    const editableCell = featureImplementation(
      features,
      FEATURE_IMPLEMENTATIONS.editableCell
    );
    const exportCsv = featureImplementation(
      features,
      FEATURE_IMPLEMENTATIONS.exportCsv
    );
    const declaredFilters = featureOptions.filters;
    const filtersOn = Array.isArray(declaredFilters);
    const headerOn = featureOptions.headerFilters === true;
    // Filled once the table exists; the table reads the count lazily.
    const filtersRef = resources.use("filters-ref", [], () =>
      signal<FiltersView | undefined>(undefined)
    );
    // One URL backend for the table, its density and its saved views — a
    // private memory store when the table does not sync with the URL.
    const urlBackends = resources.use("url-backends", [], (injector) => ({
      shared: urlAdapterFor({ urlSync: true }, injector),
      private: urlAdapterFor({ urlSync: false }, injector),
    }));
    const activeUrlAdapter = resources.use("url", [], () =>
      computed(() =>
        this.urlSync() ? urlBackends.shared : urlBackends.private
      )
    );
    const urlAdapter = activeUrlAdapter();
    // A table Angular hydrates starts from the server's answer, a desktop:
    // the reduced-motion query asked for while the table was constructed
    // noted its element for this one.
    const viewportMobile = resources.use("mobile", [], (injector) =>
      injectIsMobile({ injector, breakpoint: this.mobileBreakpoint() })
    );
    // View modes: the mode and the active row exist before the table, so
    // the `cards` mode can draw the mobile layout at any width.
    const views = viewsStateFor(features, resources, urlAdapter, this.urlKey());
    const phone = computed(() => this.forceMobile() ?? viewportMobile());
    const isMobile = computed(() => showsCards(views?.state()) || phone());
    const data = resources.use("data", [], (injector) =>
      injectTableDataLean<TRow>({
        source: computed(() => readMaybe(this.source())),
        data: this.data,
        onViewChange: this.onViewChange,
        loading: this.loading,
        error: this.error,
        columns: computed(() => flattenColumns(this.columns()).leaves),
        // Read live: the data tier outlives a change of features.
        get engine() {
          return declaresFilters(liveOptions())
            ? featureImplementation(liveFeatures(), FILTER_ENGINE)
            : undefined;
        },
        get filters() {
          return liveOptions().filters as FilterDef<TRow>[] | undefined;
        },
        get filterTypes() {
          return liveOptions().filterTypes as FilterTypeSpec[] | undefined;
        },
        featureHost: computed(() => this.view()?.table.featureHost),
        getRowId: (row) => this.rowKey()(row),
        forceMobile: isMobile,
        urlAdapter: activeUrlAdapter,
        urlKey: this.urlKey,
        defaults: this.defaults,
        paginationMode: this.paginationMode,
        locale: this.locale,
        mobileBreakpoint: this.mobileBreakpoint(),
        createEngine: computed(
          () =>
            frontendRowModelOf(
              tableFeaturesOf(this.injector, this.activeFeatures())
            ) as FrontendEngineFactory<TRow> | undefined
        ),
        injector,
      })
    );
    const source = data.source;
    const bulk = bulkActionsOf(featureOptions.bulkActions);
    const selectionState = resources.use("selection-state", [], () => ({
      controller: undefined as RowSelection | undefined,
    }));
    const selectable = featureOptions.selectable === true || bulk !== undefined;
    const selectionController =
      selectable || selectionState.controller !== undefined
        ? this.rowSelection(resources, liveOptions, source, labels)
        : undefined;
    selectionState.controller = selectionController;
    const selection = selectable ? selectionController : undefined;
    const selectionRef = resources.use("selection-ref", [], () =>
      signal<RowSelection | undefined>(undefined)
    );
    selectionRef.set(selection);
    // A grouped table renders the full filtered set as one page: a group
    // spans pages. The model reads the source before it is widened.
    const groupingRef = resources.use("grouping-ref", [], () =>
      signal<Signal<TableGrouping<TRow> | undefined> | undefined>(undefined)
    );
    const viewSource = resources.use("view-source", [], () =>
      computed(() =>
        projectedGroupingSource(source(), { model: groupingRef()?.() })
      )
    );
    // The live layout arrives with a layout feature. Without one the columns
    // stay as declared, under the display names of the layout the table was
    // given.
    const layoutRef = resources.use("layout-ref", [], () =>
      signal<Signal<ColumnLayout<TRow>> | undefined>(undefined)
    );
    this.noticeUnappliedLayout(resources, () => layoutRef() !== undefined);
    // The tree is made over the table, so the table reads it through a signal.
    const treeRef = resources.use("tree-ref", [], () =>
      signal<Signal<TableTree<TRow> | undefined> | undefined>(undefined)
    );
    const columnRename = () => {
      const rename = liveOptions().onColumnRename;
      return typeof rename === "function"
        ? (rename as (key: string, name: string) => void)
        : undefined;
    };
    const locale = resources.use("locale", [], () =>
      computed(() => this.locale() ?? this.kitEnvironment().locale)
    );
    const table = resources.use("table", [], (injector) =>
      injectDataTableLean<TRow>({
        source: viewSource,
        columns: this.columns,
        rowKey: (row) => this.rowKey()(row),
        tableLabel: this.tableLabel,
        labels,
        pager: this.pager,
        dir: computed(() => this.dir() ?? this.kitEnvironment().dir ?? "ltr"),
        locale,
        searchDebounceMs: this.searchDebounceMs(),
        forceMobile: isMobile,
        cellTemplates: this.cellTemplates,
        get selection() {
          return selectionRef();
        },
        features: this.features,
        activeFilterCount: computed(() => filtersRef()?.count() ?? 0),
        onClearFilters: () => {
          this.onClearFilters()?.();
        },
        columnLayout: this.columnLayout,
        defaultColumnLayout: this.defaultColumnLayout(),
        liveColumnLayout: computed(() => layoutRef()?.()),
        drawnCount: computed(() => treeRef()?.()?.entries.length),
        get onColumnRename() {
          return columnRename();
        },
        injector,
      })
    );
    const layoutFor = featureImplementation(
      features,
      FEATURE_IMPLEMENTATIONS.columnLayout
    );
    const liveLayout =
      layoutFor &&
      resources.use("column-layout", [layoutFor], (injector) =>
        layoutFor<TRow>(
          table.allColumns,
          {
            columnLayout: this.columnLayout,
            onColumnLayoutChange: (next) => {
              this.columnLayoutChange.emit(next);
            },
            defaultColumnLayout: this.defaultColumnLayout(),
            get onColumnRename() {
              return columnRename();
            },
          },
          injector,
          {
            columnGroups: table.columnGroups,
            get collapsible() {
              return liveOptions().collapsibleColumnGroups === true;
            },
          }
        )
      );
    layoutRef.set(liveLayout);
    resources.use("rows-change", [], (injector) =>
      effect(
        () => {
          // table.rows() changes only with the rows array, not with every
          // new source object (loading, fetching, URL state).
          const rows = table.rows();
          untracked(() => this.onRowsChange()?.(rows));
        },
        { injector }
      )
    );
    const filterMode =
      (featureOptions.filtersMode as FiltersMode | undefined) ?? "popover";
    const filterFields = featureOptions.filterFields as boolean | undefined;
    const closeHeaderFilter = featureOptions.closeHeaderFilterOnSelect === true;
    const filtersView = featureImplementation(
      features,
      FEATURE_IMPLEMENTATIONS.filtersView
    ) as typeof filtersViewFor | undefined;
    const filters =
      filtersView && declaresFilters(featureOptions)
        ? resources.use(
            "filters",
            [filtersOn, headerOn, filterMode, filterFields, closeHeaderFilter],
            () =>
              filtersView({
                injector: this.injector,
                table,
                source,
                // The host's chip labels win over the ones the definitions
                // derive, as on the other bindings.
                runtime: computed(() => {
                  const runtime = data.runtime();
                  const host = featureOptionsOf(
                    tableFeaturesOf(this.injector, this.activeFeatures())
                  ).filterLabels as
                    Readonly<Record<string, ChipLabelResolver>> | undefined;
                  return host
                    ? {
                        ...runtime,
                        filterLabels: { ...runtime.filterLabels, ...host },
                      }
                    : runtime;
                }),
                mode: filterMode,
                button: filtersOn,
                header: headerOn,
                fields: filterFields,
                closeHeaderFilterOnSelect: closeHeaderFilter,
                dir: table.dir,
                extraChips: computed(() => {
                  const chips = featureOptionsOf(
                    tableFeaturesOf(this.injector, this.activeFeatures())
                  ).extraChips;
                  return (
                    (chips as readonly ActiveFilterChip[] | undefined) ?? []
                  );
                }),
                form: this.filtersForm,
                trigger: this.filtersTrigger,
              })
          )
        : undefined;
    filtersRef.set(filters);
    const confirm: ConfirmHandler = (request) => {
      (this.confirm() ?? defaultConfirm)(request);
    };
    const rowMutations = rowMutationsFor<TRow>(
      resources,
      featureOptions,
      table.labels
    );
    const rowActions = computed(() =>
      withRowMutationActions({
        host: featureOptions.rowActions as RowAction<TRow>[] | undefined,
        mutations: rowMutations?.().actions ?? [],
        actionsHidden: table.layout().isHidden(ACTIONS_COLUMN_KEY),
      })
    );
    const history = resources.use(
      "history",
      [
        editHistoryCode,
        Boolean(featureOptions.editHistory),
        lasting.onCellEdit,
      ],
      (injector) =>
        historyFor(editHistoryCode, lasting, liveOptions, table, injector)
    );
    const bulkBar =
      bulk && selection
        ? computed((): BulkBarSlotProps<SelectionState> => ({
            selection: selection.state(),
            total: source().total,
            bulkActions: bulk,
            confirm,
            labels: table.labels(),
          }))
        : undefined;
    const rowKey = computed(() => this.rowKey());
    // The rows in the order they are drawn: what a cell's row number counts.
    // Groups, a tree and pinned rows, composed below, set another order than
    // the source's.
    const drawnRowsRef = resources.use("drawn-rows-ref", [], () =>
      signal<Signal<readonly TRow[] | undefined> | undefined>(undefined)
    );
    const drawnRows = resources.use("drawn-rows", [], () =>
      computed(() => drawnRowsRef()?.() ?? table.source().rows)
    );
    const find = resources.use(
      "find",
      [findCode, featureOptions.findInTable, urlAdapter, this.urlKey()],
      (injector) =>
        findStateFor({
          implementation: findCode,
          enabled: featureOptions.findInTable === true,
          table,
          urlAdapter,
          urlSync: true,
          urlKey: this.urlKey(),
          rows: drawnRows,
          injector,
        })
    );
    const grid = resources.use(
      "grid",
      [
        featureOptions.cellNavigation,
        editableCell,
        find,
        history,
        lasting.onCellEdit,
        lasting.onCellPaste,
        lasting.onCellFill,
        lasting.getCellSpan,
      ],
      (injector) => {
        const createGrid = featureImplementation(
          features,
          FEATURE_IMPLEMENTATIONS.gridFocus
        );
        if (
          createGrid === undefined ||
          featureOptions.cellNavigation !== true
        ) {
          table.featureState.set(SURFACE_GRID, undefined);
          return undefined;
        }
        const created = createGrid({
          table,
          enabled: true,
          rows: drawnRows,
          scrollToRow: (index) => this.scrollToGridRow?.(index),
          find,
          onActivate: (cell) => {
            const rows = drawnRows();
            const row = rows[cell.row - table.windowStart()];
            const column = table.columns()[cell.col];
            if (row === undefined || column === undefined) return;
            const rowId = table.rowKey(row);
            // Covered cells have no editor in the rendered body. Resolve
            // the current row and column at the key press, then let core
            // apply the same permission and editor gates as a pointer.
            if (
              !this.view()
                ?.bodyCells()
                .get(rowId)
                ?.some((entry) => entry.column.key === column.key)
            )
              return;
            editableCell?.({
              editing: this.view()?.editing?.(),
              row,
              column,
              rowId,
              rows,
              columns: table.allColumns(),
              rowKey: table.rowKey,
            }).begin();
          },
          host: computed(
            () =>
              ({
                onCellEdit: lasting.onCellEdit,
                onCellPaste: lasting.onCellPaste,
                onCellFill: lasting.onCellFill,
                getCellSpan: lasting.getCellSpan,
              }) as CellNavigationChannelsOptions<TRow>["host"]
          ),
          recordEdits: history?.().history.record,
          onUndo: history?.().history.undo,
          onRedo: history?.().history.redo,
          onCut: (range) => {
            this.cutSelection(range);
          },
          injector,
        });
        table.featureState.set(SURFACE_GRID, created);
        return created;
      }
    );
    const root = (): HTMLElement | null => this.root()?.nativeElement ?? null;
    resources.use("scroll-reset", [], (injector) => {
      wireScrollReset({
        root,
        keys: () => {
          const source = table.source();
          return [
            ...scrollResetKeys(source, filtersRef()?.count() ?? 0),
            // By value: a source may hand equal filters over anew.
            selectionResetKey({
              search: "",
              extra: source.extra,
              filterTree: source.filterTree,
            }),
          ];
        },
        enabled: () => this.scrollToTopOnChange(),
        offset: () => this.stickyTop(),
        gap: () => this.scrollTopGap(),
        reducedMotion: this.reducedMotion,
        injector,
      });
    });
    resources.use("find-chrome", [find, grid], (injector) =>
      wireFindChrome({ implementation: findCode, find, grid, root, injector })
    );
    const defaultDensity = resources.use("default-density", [], () =>
      this.defaultDensity()
    );
    const densityState = resources.use(
      "density",
      [featureOptions.densityChooser, urlAdapter, this.urlKey()],
      (injector) =>
        featureOptions.densityChooser === true
          ? injectDensity({
              urlAdapter,
              urlKey: this.urlKey(),
              defaultDensity,
              injector,
            })
          : undefined
    );
    const density = computed(() =>
      resolveDensity(
        this.density() ?? this.kitEnvironment().density,
        densityState?.density() ?? defaultDensity
      )
    );
    const fullscreen = resources.use(
      "fullscreen",
      [featureOptions.fullscreen],
      (injector) =>
        featureOptions.fullscreen === true
          ? injectFullscreen(
              computed(() => this.root()?.nativeElement),
              { injector: injector }
            )
          : undefined
    );
    const savedViewsOption = featureOptions.savedViews as
      SavedViewsControllerOptions | undefined;
    const savedViews = savedViewsOption
      ? computed((): SavedViewsSlotProps<SavedViewsControllerOptions> => ({
          // The views capture and apply through the table's own backend
          // and namespace; the host's explicit values still win.
          options: {
            urlAdapter,
            urlKey: this.urlKey(),
            ...savedViewsOption,
          },
          labels: table.labels(),
        }))
      : undefined;
    const columnMenuProps = computed((): ColumnMenuSlotProps<unknown> => ({
      allColumns: table.allColumns() as never,
      layout: table.layout(),
      labels: table.labels(),
      dir: table.dir(),
      sortBy: table.sortBy(),
      sortDir: table.sortDir(),
      onAutoSize: () => {
        table.autoSizeColumns(root());
      },
      onAutoSizeColumn: (key) => {
        table.autoSizeColumn(root(), key);
      },
      onSortColumn: (key, dir) => {
        table.source().setSort(key, dir);
      },
      onRenameColumn: featureOptions.onColumnRename
        ? table.layout().setName
        : undefined,
      onFilterColumn: filters?.button ? () => filters.show() : undefined,
      hasRowActions: mergedActions().hasRowActions,
      hasRowReorder: reorder !== undefined,
      groupingPanel: groupingPanel?.().state,
    }));
    const grouping = resources.use(
      "grouping",
      [
        features.some((feature) => feature.id === "grouping"),
        features.some((feature) => feature.id === "grouping-panel"),
        featureOptions.onCollapsedGroupIdsChange === undefined,
      ],
      (injector) =>
        featureImplementation(
          features,
          FEATURE_IMPLEMENTATIONS.groupingModel
        )?.<TRow>({
          table,
          source,
          features: liveFeatures,
          locale,
          injector,
        })
    );
    groupingRef.set(grouping);
    const tree = resources.use(
      "tree",
      [
        features.some((feature) => feature.id === "tree"),
        lasting.getChildren,
        lasting.getParentId,
        lasting.hasChildren,
        lasting.treeColumn,
        lasting.onLoadChildren,
        lasting.onExpandedIdsChange,
      ],
      (injector) =>
        featureImplementation(
          features,
          FEATURE_IMPLEMENTATIONS.treeModel
        )?.<TRow>(
          { table, source, features, injector },
          {
            ...lasting,
            // Read live: a host that holds the open ids gives them anew each
            // time a branch opens.
            expandedIds: computed(() => {
              const ids = liveOptions().expandedIds as
                MaybeSignalOptional<readonly string[]> | undefined;
              return ids === undefined ? undefined : readMaybe(ids);
            }),
          }
        )
    );
    treeRef.set(tree);
    this.windowFacts.set(() => {
      const current = source();
      const mode = views?.state().mode;
      // A host view draws in place of the rows and cards, so that body
      // mounts nothing. Cards use the phone count at any width.
      const replaced =
        mode !== undefined && mode !== "table" && mode !== "cards";
      return {
        rowCount: replaced ? 0 : current.rows.length,
        mobile: isMobile(),
        grouped: grouping?.() !== undefined,
        tree: tree?.() !== undefined,
        fullDataset: sourceCapabilities(current).fullDataset,
        paged: current.paginationMode === "paged",
      };
    });
    const rowDetail = resources.use(
      "detail",
      [
        features.some(
          (feature) =>
            feature.id === "row-detail" || feature.id === "nested-table"
        ),
      ],
      (injector) =>
        rowDetailOver<TRow>({ features, injector }, () => liveOptions())
    );
    // Pinning refuses a grouped table or a tree: a nested list is not a flat
    // pin stack.
    const pinning = resources.use(
      "pinning",
      [
        featureOptions.rowPinningArmed,
        featureOptions.pinnedRowIds,
        featureOptions.onPinnedRowIdsChange,
        grouping,
        tree,
        urlAdapter,
        this.urlKey(),
      ],
      (injector) =>
        featureImplementation(
          features,
          FEATURE_IMPLEMENTATIONS.rowPinningModel
        )?.<TRow>({
          features,
          getRowId: (row) => this.rowKey()(row),
          labels: table.labels,
          blocked: computed(
            () => grouping?.() !== undefined || tree?.() !== undefined
          ),
          urlAdapter,
          urlSync: true,
          urlKey: this.urlKey(),
          injector,
        })
    );
    const pinningRef = resources.use("pinning-ref", [], () =>
      signal<typeof pinning>(undefined)
    );
    pinningRef.set(pinning);
    const livePinning = resources.use("live-pinning", [], () =>
      computed(() => pinningRef()?.())
    );
    const pinningCode = featureImplementation(
      features,
      FEATURE_IMPLEMENTATIONS.rowPinning
    );
    const pinnedRows = computed(() => {
      const pins = pinning?.();
      return pins && pinningCode
        ? pinningCode.partition(table.source().rows, pins.state, (row) =>
            this.rowKey()(row)
          )
        : undefined;
    });
    drawnRowsRef.set(
      computed(() => {
        const pins = pinnedRows();
        if (pins && pins.top.length + pins.bottom.length > 0) {
          return [...pins.top, ...pins.scroll, ...pins.bottom];
        }
        const groups = grouping?.();
        const nodes = tree?.();
        return groups || nodes
          ? renderedRowsOf({
              source: table.source(),
              grouping: groups,
              tree: nodes,
            })
          : undefined;
      })
    );
    const drawnIndex = (index: number, rowId: string): number =>
      drawnRowsRef()?.() === undefined
        ? index
        : (rowPositions(drawnRows(), rowKey()).find(rowId) ?? index);
    const summaryRows = featureOptions.pinnedRows as
      PinnedRows<TRow> | undefined;
    const extraRows = featureOptions.extraRows as
      readonly ExtraRow[] | undefined;
    const getCellSpan = featureOptions.getCellSpan as
      GetCellSpan<TRow> | undefined;
    const exportOption = (): boolean | ExportCsvOptions<TRow> =>
      (liveOptions().exportCsv as
        boolean | ExportCsvOptions<TRow> | undefined) ?? false;
    const treeShape = lasting as TreeFeatureOptions<TRow>;
    const exporter = resources.use(
      "export",
      [
        exportCsv,
        exportOption() !== false,
        selection,
        grid,
        grouping,
        tree,
        lasting.getCellSpan,
      ],
      (injector) =>
        exportOption() === false
          ? undefined
          : exportCsv?.<TRow>({
              exportCsv: computed(exportOption),
              // A range names its rows by their place on screen.
              source: computed(() => {
                const option = exportOption();
                return typeof option === "object" && option.scope === "range"
                  ? { ...table.source(), rows: drawnRows() }
                  : table.source();
              }),
              // Columns hidden for this device stay in the file.
              columns: computed(() => table.layout().visibleColumns),
              context: computed(() => {
                const currentTree = tree?.();
                const getChildren = currentTree
                  ? treeShape.getChildren
                  : undefined;
                const getParentId = currentTree
                  ? treeShape.getParentId
                  : undefined;
                return {
                  selectedIds: selection?.selectedIds(),
                  getRowId: (row: TRow) => this.rowKey()(row),
                  getSelectionId: liveOptions().selectionGetId as
                    ((row: TRow) => string) | undefined,
                  allColumns: table.allColumns(),
                  range: grid?.range(),
                  rangeColumns: table.columns(),
                  firstRowIndex: table.windowStart(),
                  getCellSpan: lasting.getCellSpan as
                    GetCellSpan<TRow> | undefined,
                  grouping: grouping?.(),
                  tree: currentTree
                    ? {
                        ...currentTree,
                        ...(getChildren ? { getChildren } : {}),
                        ...(getParentId
                          ? {
                              getParentId: (row: TRow) =>
                                getParentId(row) ?? undefined,
                            }
                          : {}),
                      }
                    : undefined,
                  groupTotal: table.labels().groupTotal,
                  summaryRow: this.summaryRow(),
                };
              }),
              labels: table.labels,
              get featureHost() {
                return table.featureHost;
              },
              injector,
            })
    );
    const densityToolbar = computed((): DensityToolbar => ({
      density: density(),
      onDensityChange: (next) => {
        requestDensityChange(next, {
          controlled: this.density() !== undefined,
          setFeatureDensity: densityState?.setDensity,
          onDensityChange: (value) => {
            this.densityChange.emit(value);
          },
        });
      },
      labels: table.labels(),
    }));
    const fullscreenToolbar = fullscreen
      ? computed((): FullscreenToolbar => ({
          onToggleFullscreen: fullscreen().supported
            ? fullscreen().toggle
            : undefined,
          isFullscreen: fullscreen().active,
          labels: table.labels(),
        }))
      : undefined;
    const exportToolbar = exporter
      ? computed((): ExportToolbar => ({
          ...exporter(),
          labels: table.labels(),
        }))
      : undefined;
    const printToolbar = computed((): PrintToolbar =>
      printToolbarProps(
        featureOptions.printButton === true,
        featureOptions.onPrint as (() => void) | undefined,
        table.labels()
      )
    );
    const undoRedoToolbar = history
      ? computed((): UndoRedoToolbar => ({
          ...undoRedoToolbarProps(
            featureOptions.undoRedoButtons === true,
            history().history,
            table.labels()
          ),
          labels: table.labels(),
        }))
      : undefined;
    const columnMenuToolbar =
      table.featureOptions.enableColumnMenu === true
        ? computed(() => (table.isMobile() ? undefined : columnMenuProps()))
        : undefined;
    const assembly = featureOptions.assembly as
      Partial<AssemblyFns<TRow>> | undefined;
    const rowClassName = featureOptions.rowClassName as
      ((row: TRow, index: number) => string | undefined) | undefined;
    const rowStyle = featureOptions.rowStyle as RowStyle<TRow> | undefined;
    const rowHeight = featureOptions.rowHeight as RowHeight<TRow> | undefined;
    const isCellFlashing = (rowId: string, columnKey: string): boolean => {
      const reader =
        this.isCellFlashing() ??
        (featureOptions.isCellFlashing as
          ((rowId: string, columnKey: string) => boolean) | undefined);
      return reader?.(rowId, columnKey) ?? false;
    };
    // The pin entries ride the actions column beside the host's actions.
    const mergedActions = computed(() =>
      withRowPinActions({
        rowActions: rowActions().rowActions,
        hasRowActions: rowActions().hasRowActions,
        pinning: pinning?.() !== undefined,
        pins: pinning?.()?.actions ?? [],
        actionsHidden: table.layout().isHidden(ACTIONS_COLUMN_KEY),
      })
    );
    const groupingPanel = resources.use(
      "grouping-panel",
      [features.find((feature) => feature.id === "grouping-panel"), grouping],
      (injector) =>
        featureImplementation(
          features,
          FEATURE_IMPLEMENTATIONS.groupingPanelModel
        )?.({
          table,
          source: viewSource,
          features,
          grouping,
          runtime: () => tableRuntimeFor(table, viewSource, features, grouping),
          injector,
        })
    );
    const reorder = resources.use(
      "reorder",
      [features.some((feature) => feature.id === "row-reorder"), grouping],
      (injector) =>
        featureImplementation(
          features,
          FEATURE_IMPLEMENTATIONS.rowReorderModel
        )?.({
          features: liveFeatures,
          runtime: () =>
            tableRuntimeFor(table, viewSource, liveFeatures, grouping),
          injector,
        })
    );
    // The column menu lists a hidden reorder column; only a visible one draws.
    const reorderHidden = resources.use("reorder-hidden", [table], () =>
      computed(() => table.layout().isHidden(REORDER_COLUMN_KEY))
    );
    // Editing code comes with the editing features; a table without one
    // never reaches it.
    const createEditing = featureImplementation(
      features,
      FEATURE_IMPLEMENTATIONS.editing
    );
    const editing = resources.use(
      "editing",
      [
        lasting.onCellEdit,
        lasting.rowEditing,
        lasting.onRowEdit,
        lasting.batchEditing,
        lasting.onBatchEdit,
        lasting.dirtyIndicators,
        lasting.onDirtyChange,
        lasting.onEditStart,
        lasting.onEditCancel,
        lasting.onEditCommit,
        lasting.validateRow,
        lasting.applyEdit,
        lasting.onEditRollback,
        lasting.formatEditError,
        lasting.onEditError,
        lasting.rowEditIcons,
        lasting.onValidationFail,
        lasting.editActivation,
        history,
        grouping,
      ],
      (injector) =>
        createEditing?.<TRow>({
          live: computed(() => {
            const options = liveOptions();
            return {
              rows: drawnRows(),
              columns: table.allColumns(),
              rowKey: this.rowKey(),
              rowVersion:
                options.rowVersion as LiveEditConflictInput<TRow>["rowVersion"],
              editConflictPolicy: options.editConflictPolicy as
                EditConflictPolicy | undefined,
              onEditConflict: options.onEditConflict as
                EditConflictHandler<TRow> | undefined,
            };
          }),
          featureOptions: editingOptionsFor(
            lasting,
            history,
            editHistoryCode,
            table.rowKey
          ),
          activation: computed(
            () =>
              featureOptionsOf(
                tableFeaturesOf(this.injector, this.activeFeatures())
              ).editActivation as "doubleClick" | "click" | undefined
          ),
          columns: computed(() => table.allColumns()),
          get featureHost() {
            return table.featureHost;
          },
          labels: table.labels,
          injector,
        })
    );

    const batchBar =
      editing === undefined
        ? undefined
        : computed((): BatchEditBarProps<TRow> | undefined => {
            const current = editing();
            if (current.batch === undefined) return undefined;
            return {
              batch: current.batch,
              contested: current.conflict?.anyContested,
              labels: table.labels(),
            };
          });
    const virtualizer = featureImplementation(
      liveFeatures(),
      FEATURE_IMPLEMENTATIONS.virtualize
    );
    const viewsLayout = viewsLayoutFor(views, resources, {
      table,
      source: viewSource,
      selection: selectionRef,
      maxHeight: () => this.maxHeight(),
      virtualOverscan: () =>
        featureOptions.virtualOverscan as number | undefined,
      virtualScrollMargin: () =>
        featureOptions.virtualScrollMargin as number | undefined,
      phone,
      lines: virtualizer?.lines,
      pageOffset: injectMeasuredWindowScrollMargin,
    });
    this.viewBodySlot?.set(viewsLayout?.body ?? null);
    const scrollRows = computed(
      () => pinnedRows()?.scroll ?? table.source().rows
    );
    const drawnScrollBox = (): HTMLElement | null =>
      (table.isMobile()
        ? this.mobileCards()?.scrollElement()
        : this.desktopTable()?.scrollElement()) ?? null;
    const bodyWindow = resources.use(
      "body-window",
      [
        grouping,
        tree,
        rowDetail,
        extraRows,
        pinning,
        featureOptions.virtualize,
        virtualizer,
        featureOptions.estimateRowSize,
        featureOptions.estimateCardSize,
        featureOptions.rowHeight,
        featureOptions.virtualOverscan,
        featureOptions.virtualScrollMargin,
        this.maxHeight() != null,
      ],
      (injector) =>
        bodyWindowFor({
          table,
          grouping,
          tree,
          expandable: rowDetail !== undefined,
          scrollRows,
          featureOptions,
          virtualizer,
          rowKey: (row) => this.rowKey()(row),
          maxHeight: this.maxHeight(),
          scrollBox: drawnScrollBox,
          root: () => this.root()?.nativeElement ?? null,
          printing: this.nativePrinting,
          awaited: this.awaitedWindow,
          viewport: () => this.firstScreenfulHeight(),
          rowDetail,
          extraRows,
          injector,
        })
    );
    this.scrollToGridRow = (index) => {
      const row = drawnRows()[index - table.windowStart()];
      if (row === undefined) return;
      const localIndex = (pinnedRows()?.scroll ?? drawnRows()).indexOf(row);
      const window = bodyWindow();
      const entries: readonly object[] =
        window.groupingEntries ??
        window.treeEntries ??
        window.virtualization.rows;
      const drawn =
        localIndex < 0 ||
        entries.some((entry) => "row" in entry && entry.row === row);
      // Past the first screenful, the row waits for the window that can
      // scroll to it. A later request replaces the one still waiting.
      const waits =
        !drawn &&
        window.scrollToRowIndex === undefined &&
        untracked(this.awaitedWindow) !== undefined;
      this.awaitedGridRow.set(waits ? index : undefined);
      if (!drawn) window.scrollToRowIndex?.(localIndex);
    };
    resources.use("awaited-grid-row", [bodyWindow], (injector) =>
      effect(
        () => {
          const index = this.awaitedGridRow();
          if (index === undefined) return;
          if (bodyWindow().scrollToRowIndex === undefined) return;
          untracked(() => {
            this.awaitedGridRow.set(undefined);
            this.scrollToGridRow?.(index);
          });
        },
        { injector }
      )
    );
    resources.use("find-window", [find, bodyWindow], (injector) =>
      scrollFindWindow({
        implementation: findCode,
        find,
        rows: drawnRows,
        firstRowIndex: computed(() => table.windowStart()),
        scrollToIndex: () => (index) =>
          this.scrollToGridRow?.(table.windowStart() + index),
        injector,
      })
    );
    const rowActionList = computed(() => mergedActions().rowActions);
    const columnWindow = resources.use(
      "column-window",
      [featureOptions.virtualizeColumns],
      (injector) =>
        injectColumnWindow<TRow>({
          columns: table.columns,
          enabled: computed(
            () =>
              featureOptions.virtualizeColumns === true &&
              !this.nativePrinting()
          ),
          widths: computed(() => table.layout().state.widths),
          pinnedKeys: computed(() => {
            const { pinned } = table.layout().state;
            return new Set(
              Object.keys(pinned).filter((key) => pinned[key] !== undefined)
            );
          }),
          getScrollElement: () => this.desktopTable()?.scrollElement() ?? null,
          injector,
        })
    );
    const stickyToolbar = resources.use("sticky-toolbar", [], (injector) =>
      this.stickyToolbarLayout(injector)
    );
    const emptyUnderHeader = computed(() =>
      chromeEmptyUnderHeader({
        body: table.bodyRegion(),
        emptyVariant: table.emptyVariant(),
        headerFilters: headerOn,
        isMobile: table.isMobile(),
      })
    );
    const surface = buildSurfaceBody({
      emptyUnderHeader,
      table,
      bodyWindow,
      columnWindow,
      selection,
      grid,
      drawnRows,
      drawnIndex,
      editing,
      get reorder() {
        return reorderHidden() ? undefined : reorder;
      },
      grouping,
      rowDetail,
      pinnedRows,
      summaryRows,
      extraRows,
      getCellSpan,
      rowActionList,
      rowKey,
      assembly,
      rowClassName,
      rowStyle,
      rowHeight,
      density,
      labels,
      featureOptions,
      maxHeight: () => this.maxHeight(),
      stickyHeader: () => this.stickyHeader(),
      stickyTop: () => stickyToolbar.headerTop(),
      onRowClick: () => this.onRowClick(),
      prefetch: () => this.prefetch(),
      summaryRow: () => this.summaryRow(),
    });
    const {
      body,
      bodyCells,
      showActions,
      bodyColSpan,
      renderedColumns,
      columnSpacers,
      columnIndex,
      virtualization,
      groupHeaders,
      editableCells,
      actionsCells,
      expandToggles,
      summary,
      showSummary,
      detailParent,
      stickyHead,
      reportHeaderHeight,
    } = surface;
    const findBar = findBarFor(find, table.labels);
    // The palette and the menu bring their props' builders with them.
    const commandPalette = featureImplementation(
      features,
      COMMAND_PALETTE_VIEW
    )?.({
      commandPalette:
        featureOptions.commandPalette as CommandPaletteInjectOptions["commandPalette"],
      onPrint: featureOptions.onPrint as (() => void) | undefined,
      labels: table.labels,
      dir: table.dir,
      clearFilters: table.clearFilters,
      featureHost: table.featureHost,
      exportCsv: exporter,
      filterCount: computed(() => filtersRef()?.count() ?? 0),
    });
    const contextMenu = featureImplementation(
      features,
      CONTEXT_MENU_VIEW
    )?.({
      contextMenu:
        featureOptions.contextMenu as TableContextMenuOptions<TRow>["contextMenu"],
      table,
      pinning,
      grid,
      filters,
      rows: drawnRows,
      rowKey: (row) => this.rowKey()(row),
      onCellCut: computed(() => {
        const cut = featureOptionsOf(
          tableFeaturesOf(this.injector, this.activeFeatures())
        ).onCellCut;
        return cut as ((range: CellRange) => void) | undefined;
      }),
    });
    const cellAttrs = cellAttrsWithFind(table, grid, find, findCode);
    const markedCellAttrs = (
      column: ColumnDef<TRow>,
      index: number,
      col: number,
      rowId?: string
    ): Attrs => {
      const place = rowId === undefined ? index : drawnIndex(index, rowId);
      const attrs = cellAttrs(column, place, col);
      if (rowId === undefined || !isCellFlashing(rowId, column.key)) {
        return attrs;
      }
      return { ...attrs, "data-flash": "" };
    };
    const currentVirtualization = resources.use("view-virtualization", [], () =>
      signal(virtualization)
    );
    currentVirtualization.set(virtualization);
    const viewTable = resources.use("view-table", [table], () => {
      // Feature capabilities remain live getters on this stable view identity.
      const model = Object.defineProperties(
        { ...table },
        Object.getOwnPropertyDescriptors(table)
      );
      // A page sentinel below a box the rows scroll in never leaves view.
      Object.defineProperty(model, "loadMoreAttrs", {
        value: (): Attrs =>
          this.maxHeight() != null && table.source().rows.length > 0
            ? {}
            : table.loadMoreAttrs(),
      });
      // A bounded virtual body requests more rows at its own scroll end.
      Object.defineProperty(model, "canLoadMore", {
        value: computed(
          () =>
            !this.nativePrinting() &&
            table.canLoadMore() &&
            !(this.maxHeight() != null && currentVirtualization()().enabled)
        ),
      });
      return model;
    });
    resources.use("box-load-more", [viewTable, viewsLayout], (injector) =>
      boxLoadMore({
        box: computed(() => {
          if (this.maxHeight() == null) return null;
          return viewsLayout?.body()
            ? viewsLayout.scrollBox()
            : drawnScrollBox();
        }),
        enabled: viewTable.canLoadMore,
        itemCount: computed(
          () => treeRef()?.()?.entries.length ?? table.source().rows.length
        ),
        loadMore: table.loadMore,
        injector,
      })
    );
    this.view.set({
      emptyUnderHeader,
      table: viewTable,
      classNames: this.classNames,
      renderCard: this.renderCard,
      renderRowActions: this.renderRowActions,
      isCellFlashing,
      selection,
      selectionRowId: (row) => {
        const getId = liveOptions().selectionGetId as
          ((row: TRow) => string) | undefined;
        return (getId ?? this.rowKey())(row);
      },
      grid,
      findBar,
      commandPalette,
      contextMenu,
      drawnIndex,
      drawnRows,
      markedCellAttrs,
      filters,
      bulkBar,
      rowActions: rowActionList,
      density,
      stickyHead,
      reportHeaderHeight,
      toolbarEntry: computed(() => ({ labels: table.labels() })),
      rowMutations,
      groupingPanel,
      get reorder() {
        return reorderHidden() ? undefined : reorder;
      },
      tree,
      treeCellFilled: table.slotFills.has(TREE_CELL.id),
      columnSelect:
        grid !== undefined && featureOptions.columnSelectionCheckbox === true,
      rowDetail,
      bodyCells,
      cellSpanAppearance: featureOptions.cellSpanAppearance as
        CellSpanAppearance | undefined,
      expandToggles,
      detailParent,
      summary,
      showSummary,
      editing,
      editableCells,
      showActions,
      actionsCells,
      batchBar,
      grouping,
      virtualization,
      body,
      groupHeaders,
      bodyColSpan,
      columns: renderedColumns,
      columnSpacers,
      columnIndex,
      rowActionsLayout: featureOptions.rowActionsLayout as
        RowActionsLayout | undefined,
      toolbarAttrs: stickyToolbar.attrs,
      sortSelect: computed(() =>
        toolbarSortOptions(
          this.sortByOptions(),
          viewTable.isMobile(),
          viewTable.sortByOptions()
        )
      ),
      confirm,
    });
    table.featureState.set(DENSITY_TOOLBAR_STATE, densityToolbar);
    table.featureState.set(FULLSCREEN_TOOLBAR_STATE, fullscreenToolbar);
    table.featureState.set(EXPORT_TOOLBAR_STATE, exportToolbar);
    table.featureState.set(PRINT_TOOLBAR_STATE, printToolbar);
    table.featureState.set(UNDO_REDO_TOOLBAR_STATE, undoRedoToolbar);
    table.featureState.set(SAVED_VIEWS_TOOLBAR_STATE, savedViews);
    table.featureState.set(COLUMN_MENU_TOOLBAR_STATE, columnMenuToolbar);
    table.featureState.set(SURFACE_OCCUPIED, {
      grid: grid !== undefined,
      grouping: grouping !== undefined,
      editing: editing !== undefined,
    });
    resources.use("mounted-features", [], (injector) => {
      const liveFeatures = computed(() =>
        tableFeaturesOf(this.injector, this.activeFeatures())
      );
      const runtime = tableRuntimeFor(
        table,
        viewSource,
        liveFeatures,
        computed(() => this.view()?.grouping?.()),
        computed(() => {
          const current = this.view();
          const options = liveOptions();
          return {
            filterDefs: data.runtime().defs,
            filterRegistry: data.runtime().registry,
            columnLayoutLive: layoutRef() !== undefined,
            selection: current?.selection?.state(),
            tree: current?.tree?.(),
            views: viewsLayout?.contribution(),
            rowPinning: livePinning(),
            editing: current?.editing?.(),
            find: find?.(),
            density: densityState
              ? {
                  density: densityState.density(),
                  onDensityChange: densityState.setDensity,
                }
              : undefined,
            fullscreen: fullscreen?.(),
            contextMenu: liveFeatures().some(
              (feature) => feature.id === "context-menu"
            )
              ? { items: table.featureHost.contextMenuItems }
              : undefined,
            commandPalette: paletteContribution(
              options.commandPalette,
              table.featureHost.commands
            ),
            print: printContribution(options),
            rowActions: options.rowActions as
              readonly RowAction<TRow>[] | undefined,
            bulkActions: options.bulkActions as
              readonly BulkAction[] | undefined,
          };
        })
      );
      return mountTableFeatures(liveFeatures, {
        runtime,
        state: table.featureState,
        injector,
      });
    });
  }
}

/** Grouping keys from a feature patch, which may be one key or a list. */
/** The `views` feature's mode and active row, when composed. */
function viewsStateFor(
  features: readonly AdaptTableFeature[],
  resources: FeatureResources,
  urlAdapter: UrlStateAdapter,
  urlKey: string | undefined
): ViewsRuntime | undefined {
  const code = featureImplementation(features, FEATURE_IMPLEMENTATIONS.views);
  const feature = features.find((entry) => entry.id === VIEWS_FEATURE.id);
  if (code === undefined || feature === undefined) return undefined;
  return resources.use("views", [feature, urlAdapter, urlKey], (injector) =>
    code.state({ feature, urlAdapter, urlKey, injector })
  );
}

/** The `views` feature's contribution and host body, once the table exists. */
function viewsLayoutFor<TRow>(
  views: ViewsRuntime | undefined,
  resources: FeatureResources,
  input: Omit<ViewsAttachInput<TRow>, "injector">
): ReturnType<ViewsRuntime["attach"]> | undefined {
  if (views === undefined) return undefined;
  return resources.use(
    "views-layout",
    [views, input.lines, input.maxHeight()],
    (injector) => views.attach<TRow>({ ...input, injector })
  );
}

function groupByKeys(value: unknown): readonly string[] {
  if (typeof value === "string") return [value];
  if (!Array.isArray(value)) return [];
  return value as readonly string[];
}

/** The host's commands, when the palette is armed. The array is the host's. */
function paletteContribution<TCommand extends { readonly key: string }>(
  commandPalette: unknown,
  commands: readonly TCommand[]
): { readonly commands: readonly TCommand[] } | undefined {
  if (commandPalette === false) return undefined;
  if (commandPalette === undefined && commands.length === 0) return undefined;
  return { commands };
}

/** The host's print handler, when the toolbar button was asked for. */
function printContribution(
  options: Readonly<Record<string, unknown>>
): { onPrint: () => void } | undefined {
  const onPrint = options.onPrint;
  if (options.printButton !== true || typeof onPrint !== "function") {
    return undefined;
  }
  return { onPrint: onPrint as () => void };
}

/** The composed features that cannot run on one table. */
function featureNoticesOf<TRow>(
  view: TableView<TRow>,
  options: Readonly<Record<string, unknown>>
) {
  const keys = groupByKeys(options.groupBy);
  return chromeFeatureNotices({
    options: {
      virtualize: options.virtualize === true,
      onCellEdit: options.onCellEdit,
      rowEditing: options.rowEditing === true,
      onRowEdit: options.onRowEdit,
      batchEditing: options.batchEditing === true,
      onBatchEdit: options.onBatchEdit,
      exportCsv: options.exportCsv as
        boolean | ExportCsvOptions<TRow> | undefined,
      pinnedRowIds: options.pinnedRowIds,
      onPinnedRowIdsChange: options.onPinnedRowIdsChange,
    },
    source: view.table.source(),
    groupByKeys: keys,
    rowReorderRequested:
      options.rowReorder != null && options.rowReorder !== false,
    nestedArmed:
      keys.length > 0 || options.tree != null || options.nestedTable != null,
    hasEditableColumn: view.table
      .columns()
      .some((column) => column.editable != null),
    labels: view.table.labels(),
  });
}

/** What the status strip shows for one table. */
function statusBarSlotProps<TRow>(
  view: TableView<TRow>,
  options: Readonly<Record<string, unknown>>,
  notices: ReturnType<typeof chromeFeatureNotices>
) {
  const source = view.table.source();
  return {
    enabled: options.statusBar === true,
    shown: source.rows.length,
    page: source.page,
    limit: source.limit,
    total: source.total,
    selected: view.selection?.selectedCount() ?? 0,
    stats:
      options.selectionStats === true
        ? selectionStatsOf({
            enabled: true,
            range: view.grid?.range() ?? null,
            rows: view.drawnRows(),
            columns: view.table.columns(),
            firstRowIndex: view.table.windowStart(),
          })
        : null,
    labels: view.table.labels(),
    notices,
  };
}

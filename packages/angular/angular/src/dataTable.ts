/**
 * The headless table: sorting, search, pagination, visible columns, labels
 * and the attributes every table element carries, as signals over a
 * `TableSource`. Renders nothing — the component that calls it draws
 * its own markup and applies the attributes with {@link AdaptAttrs}.
 */
import {
  type ColumnGroupRecord,
  type Direction,
  pageSizeOptions,
  type PaginationInfo,
  type PaginationSlot,
  type SortByOption,
  type SortLevel,
  type TableLabels,
  type TableSource,
  visibleColumns,
} from "@adapttable/core";
import {
  type AssemblyFns,
  bodyCanLoadMore,
  cardPositionAttributes,
  cardSetSize,
  cellAttributes,
  cellsDrawnOutside,
  type ChromeBodyRegion,
  chromeBodyRegion,
  chromeEmptyVariant,
  chromeIsRefreshing,
  chromeShowFooter,
  clearChromeFilters,
  clearSearchAndFilters,
  columnFlexShares,
  columnValue,
  computePagination,
  type CssProperties,
  declaredColumnLayout,
  deriveSortByOptions,
  desktopTableStyle,
  type FeatureHostState,
  featureLabelsOf,
  type FeatureListEntry,
  fetchNextBodyPage,
  gridCellAttributes,
  gridColumnHeaderAttributes,
  gridContainerAttributes,
  gridRowAttributes,
  headerCellAttributes,
  headerRowAttributes,
  type HtmlGroupedHeaderCell,
  nextSortLevels,
  type PaginationControl,
  paginationSlots,
  resolveAssembly,
  resolveTableLabels,
  responsiveColumns,
  rowAttributes,
  sameItems,
  SEARCH_DEBOUNCE_MS,
  sortButtonAttributes,
  sourceWindowStart,
  tableAttributes,
  tableErrorState,
  warnDuplicateColumnKeys,
} from "@adapttable/core/binding";
import {
  assertInInjectionContext,
  computed,
  effect,
  inject,
  Injector,
  type Signal,
  signal,
  type TemplateRef,
} from "@angular/core";

import { trackTableStatus } from "./a11y/tableStatusState";
import type { Attrs } from "./attrContracts";
import type { AdaptCellTemplate } from "./cellTemplate";
import {
  type CellContext,
  type ColumnDef,
  type ColumnInput,
  flattenColumns,
  resolveColumns,
} from "./columnDef";
import {
  type ColumnLayout,
  type ColumnLayoutOptions,
  drawnColumnLayout,
} from "./columns/columnLayout";
import { HEADLESS_LAYOUT_DRAWING } from "./columns/columnLayoutDrawing";
import {
  type AdaptTableFeature,
  featureHostFor,
  featureOptionsOf,
  featureSlotFillsOf,
  tableFeaturesOf,
} from "./featureHost";
import { createFeatureState, type FeatureState } from "./featureState";
import { keepingBusyFocus } from "./focus/focusNear";
import { keepingPagerFocus } from "./focus/pagerFocus";
import { withRailRoom } from "./layout/railRoom";
import type { SearchField } from "./searchContracts";
import { createSearchField } from "./searchInput";
import type { RowSelection } from "./selection/selection";
import { selectionIdOf } from "./selection/selectionId";
import type { SlotFills } from "./slotContracts";
import { type MaybeSignal, type MaybeSignalOptional, readMaybe } from "./store";

export type { SearchField, SearchInput } from "./searchContracts";

/**
 * Options for {@link injectDataTable}.
 *
 * @public
 */
export interface DataTableOptions<TRow> extends ColumnLayoutOptions {
  /** The rows and view state, from `injectFrontendData` or your own tier. */
  readonly source: Signal<TableSource<TRow>>;
  /** Column definitions, and header groups over them. */
  readonly columns: MaybeSignal<readonly ColumnInput<TRow>[]>;
  /** A row's stable id. */
  readonly rowKey: (row: TRow) => string;
  /** The table's accessible name. Defaults to the `table` label. */
  readonly tableLabel?: MaybeSignalOptional<string>;
  /** Translated labels, merged over the English defaults. */
  readonly labels?: MaybeSignalOptional<TableLabels>;
  /** `false` leaves the built-in pager out; the table keeps paging. */
  readonly pager?: MaybeSignalOptional<boolean>;
  /** Text direction. Defaults to `"ltr"`. */
  readonly dir?: MaybeSignal<Direction>;
  /** Show the mobile layout's columns. Defaults to `false`. */
  readonly forceMobile?: MaybeSignal<boolean>;
  /** Active locale for columns that read by `i18n` path. */
  readonly locale?: MaybeSignalOptional<string>;
  /** How long the search box waits after typing stops, in ms. Defaults to 300. */
  readonly searchDebounceMs?: number;
  /** Shift-click adds a column to the sort instead of replacing it. */
  readonly multiSort?: boolean;
  /** Columns share the container's width instead of overflowing it. */
  readonly fitColumns?: MaybeSignal<boolean>;
  /** User widths, which win over everything else. */
  readonly columnWidths?: MaybeSignalOptional<Readonly<Record<string, number>>>;
  /**
   * Cell templates declared in the component's own template with
   * `adaptCellTemplate` — pass `viewChildren(AdaptCellTemplate)`. A template
   * fills the cell of the column whose key it names, unless the column has
   * its own `cell`.
   */
  readonly cellTemplates?: Signal<readonly AdaptCellTemplate[]>;
  /**
   * Row selection from `injectSelection`. With it, every row states
   * whether it is selected.
   */
  readonly selection?: RowSelection;
  /** Called after the table clears its filters from the empty state. */
  readonly onClearFilters?: () => void;
  /**
   * How many filters are set, from `filterChipsFor`. An empty table under an
   * active filter says nothing matched rather than that nothing exists.
   */
  readonly activeFilterCount?: Signal<number>;
  /** Features this table composes, beside the provided ones. */
  readonly features?: MaybeSignalOptional<
    readonly FeatureListEntry<AdaptTableFeature>[]
  >;
  /** The injector to run in. Omit to use the current injection context. */
  readonly injector?: Injector;
}

/**
 * Options for {@link injectDataTableLean}.
 *
 * @public
 */
export interface DataTableLeanOptions<TRow> extends DataTableOptions<TRow> {
  /**
   * The live column layout a composed layout feature brings. While it is
   * `undefined`, the table draws the columns as they are declared.
   */
  readonly liveColumnLayout: Signal<ColumnLayout<TRow> | undefined>;
  /**
   * How many items the body draws, while that is not one for each loaded row:
   * the open rows of a tree. A page that draws nothing new, such as the
   * children of a closed row, does not load the page after it.
   */
  readonly drawnCount?: Signal<number | undefined>;
  /**
   * The search box a composed `search()` brings. While it is `undefined` a
   * term commits as it is set, and `searchInputAttrs` is empty.
   */
  readonly searchField?: Signal<SearchField | undefined>;
}

/** What the live column layout is built over. */
interface LayoutParts<TRow> {
  readonly allColumns: Signal<readonly ColumnDef<TRow>[]>;
  readonly columnGroups: Signal<ReadonlyMap<string, ColumnGroupRecord<TRow>>>;
  readonly collapsible: boolean;
}

/**
 * Everything a headless Angular table renders from.
 *
 * @public
 */
export interface DataTable<TRow> {
  /** The source the table reads. */
  readonly source: Signal<TableSource<TRow>>;
  /** The rows on the current page. */
  readonly rows: Signal<readonly TRow[]>;
  /** Whether there are no rows and nothing is loading. */
  readonly isEmpty: Signal<boolean>;
  /** The columns visible in the current layout, defaults filled. */
  readonly columns: Signal<readonly ColumnDef<TRow>[]>;
  /** Every declared column, hidden ones included, defaults filled. */
  readonly allColumns: Signal<readonly ColumnDef<TRow>[]>;
  /** The header groups over the columns, by id. */
  readonly columnGroups: Signal<ReadonlyMap<string, ColumnGroupRecord<TRow>>>;
  /**
   * The header rows while any column sits in a group — group cells spanning
   * their columns, then the columns — or `null` for one plain header row.
   */
  readonly headerPlan: Signal<HtmlGroupedHeaderCell[][] | null>;
  /**
   * The header planner the `columnGroups` feature supplies; without it the
   * planner returns `null`, one flat header row.
   */
  readonly groupedHeaderPlan: Signal<AssemblyFns<TRow>["groupedHeaderPlan"]>;
  /**
   * The user's column layout: hidden, ordered, pinned, resized and renamed
   * columns, and every change a column menu makes.
   */
  readonly layout: Signal<ColumnLayout<TRow>>;
  /**
   * Whether a header can rename its column: the host passed `onColumnRename`.
   */
  readonly canRenameColumns: boolean;
  /** Whether the mobile layout's columns show. */
  readonly isMobile: Signal<boolean>;
  /** Labels: English defaults with the overrides merged. */
  readonly labels: Signal<Required<TableLabels>>;
  /** Text direction. */
  readonly dir: Signal<Direction>;
  /** Page count and the visible range. */
  readonly pagination: Signal<PaginationInfo>;
  /** The sort, first level first; empty while nothing is sorted. */
  readonly sortLevels: Signal<readonly SortLevel[]>;
  /** Sort choices derived from the sortable columns, for a sort select. */
  readonly sortByOptions: Signal<SortByOption[]>;
  /** The committed search term. */
  readonly search: Signal<string>;
  /** What the search box shows: the term as typed, before it commits. */
  readonly searchValue: Signal<string>;
  /**
   * Which body renders: a skeleton on the first load, the empty state, the
   * card list on a phone or the table on a desktop.
   */
  readonly bodyRegion: Signal<ChromeBodyRegion>;
  /**
   * Why the body is empty: `"noResults"` when a search or filter matched
   * nothing, `"noData"` when there is nothing at all.
   */
  readonly emptyVariant: Signal<"noData" | "noResults">;
  /** Whether the paged footer shows. */
  readonly showFooter: Signal<boolean>;
  /** The numbered pager's pages and gaps, keyed. */
  readonly pagerSlots: Signal<PaginationSlot[]>;
  /**
   * The table's paging as the kits' pager components take it: the same
   * shape `injectPagination` reads through a link.
   */
  readonly paging: Signal<PaginationControl>;
  /** The page sizes a rows-per-page control offers. */
  readonly pageSizeOptions: Signal<readonly number[]>;
  /**
   * Whether an infinite list has more rows to load — what a phone shows in
   * place of the pager.
   */
  readonly canLoadMore: Signal<boolean>;
  /** Where the rendered rows start in the dataset. */
  readonly windowStart: Signal<number>;
  /**
   * What the table says after a sort or a page: empty on the first settle,
   * and whenever nothing a reader cares about moved. Render it in a live
   * region that is present from the first paint.
   */
  readonly statusAnnouncement: Signal<string>;
  /** Say a message through the same region, such as a column's new width. */
  readonly announce: (message: string) => void;
  /**
   * The failure to show in place of the rows, or absent when the load
   * succeeded. Retry is offered only when the source can ask again.
   */
  readonly errorState: Signal<
    | {
        readonly error: Error;
        readonly retry?: () => void;
        readonly retrying: boolean;
      }
    | undefined
  >;
  /**
   * A background refresh: fetching, while the rows already on screen stay.
   */
  readonly isRefreshing: Signal<boolean>;
  /** The features composed on this table. */
  readonly featureHost: FeatureHostState;
  /** Typed values mounted features share with this table's slot components. */
  readonly featureState: FeatureState;
  /**
   * The configuration the features merge (`enableColumnMenu`,
   * `densityChooser` and the rest), from the current composition.
   */
  readonly featureOptions: Readonly<Record<string, unknown>>;
  /** Which components the features draw into each slot. */
  readonly slotFills: SlotFills;
  /** Whether any feature fills a slot. */
  readonly hasSlot: (slot: { readonly id: string }) => boolean;
  /** Advance a column's sort: ascending, descending, then off. */
  readonly toggleSort: (key: string) => void;
  /** Commit a search term now, trimmed. */
  readonly setSearch: (term: string) => void;
  /** Type into the search box; the term commits once typing pauses. */
  readonly setSearchValue: (text: string) => void;
  /** Go to a 1-based page. */
  readonly setPage: (page: number) => void;
  /** Change the page size. */
  readonly setLimit: (limit: number) => void;
  /** Clear every filter, then call `onClearFilters`. */
  readonly clearFilters: () => void;
  /**
   * Clear the search as well as every filter, then call `onClearFilters`:
   * what the no-results view offers.
   */
  readonly clearSearchAndFilters: () => void;
  /**
   * Size every visible column to its rendered content, measured under
   * `root`, and keep the widths in the layout. A table whose features apply
   * no layout keeps its widths.
   */
  readonly autoSizeColumns: (root: Element | null) => void;
  /** Size one column to its rendered content. */
  readonly autoSizeColumn: (root: Element | null, key: string) => void;
  /** Load the next rows of an infinite list, unless they are loading. */
  readonly loadMore: () => void;
  /** A row's stable id. */
  readonly rowKey: (row: TRow) => string;
  /** A cell's accessor value. */
  readonly cellValue: (column: ColumnDef<TRow>, row: TRow) => unknown;
  /** The `<table>` element's attributes. */
  readonly tableAttrs: () => Attrs;
  /**
   * A desktop table reports its scroll box's width while a column is pinned
   * or has a `responsivePriority`, so what does not fit the box stands down.
   */
  readonly reportPinBoxWidth: (px: number) => void;
  /** The header row's attributes. */
  readonly headerRowAttrs: () => Attrs;
  /** A header cell's attributes: scope, sort state, alignment and size. */
  readonly headerCellAttrs: (column: ColumnDef<TRow>) => Attrs;
  /** A column's sort control: type, name, sort index and its click. */
  readonly sortButtonAttrs: (column: ColumnDef<TRow>) => Attrs;
  /** A body row's attributes. */
  readonly rowAttrs: (row: TRow, index: number) => Attrs;
  /** A body cell's attributes. */
  readonly cellAttrs: (column: ColumnDef<TRow>) => Attrs;
  /** A phone card's attributes: its row identity and place in the list. */
  readonly cardAttrs: (row: TRow, index: number) => Attrs;
  /**
   * The load-more area's attributes: once it scrolls near the viewport, the
   * next rows load, and it keeps loading while the list is too short to push
   * it away.
   */
  readonly loadMoreAttrs: () => Attrs;
  /** The load-more button's attributes: its label, its state and its click. */
  readonly loadMoreButtonAttrs: () => Attrs;
  /**
   * The search box's attributes: its text, and an input handler that commits
   * the term once typing pauses.
   */
  readonly searchInputAttrs: () => Attrs;
}

/**
 * The headless table for an Angular component.
 *
 * @param options - See {@link DataTableOptions}.
 * @returns Signals and attribute getters; see {@link DataTable}.
 *
 * @public
 */
export function injectDataTable<TRow>(
  options: DataTableOptions<TRow>
): DataTable<TRow> {
  if (!options.injector) assertInInjectionContext(injectDataTable);
  const injector = options.injector ?? inject(Injector);
  return dataTableWith(options, injector, {
    layoutOver: (parts) =>
      drawnColumnLayout(
        HEADLESS_LAYOUT_DRAWING,
        parts.allColumns,
        options,
        injector,
        parts
      ),
    searchOver: (search, setSearch, labels) => {
      const field = createSearchField(
        search,
        setSearch,
        options.searchDebounceMs ?? SEARCH_DEBOUNCE_MS,
        labels,
        injector
      );
      return () => field;
    },
  });
}

/**
 * The headless table for a table that composes its features: everything
 * `injectDataTable` does, with no column layout of its own. A table whose
 * features apply no layout never loads the layout controller.
 *
 * @param options - See {@link DataTableLeanOptions}.
 * @returns Signals and attribute getters; see {@link DataTable}.
 *
 * @public
 */
export function injectDataTableLean<TRow>(
  options: DataTableLeanOptions<TRow>
): DataTable<TRow> {
  if (!options.injector) assertInInjectionContext(injectDataTableLean);
  return dataTableWith(options, options.injector ?? inject(Injector), {
    layoutOver: () => options.liveColumnLayout,
    searchOver: () => () => options.searchField?.(),
    drawnCount: options.drawnCount,
  });
}

/** The parts a table brings itself, or takes from its features. */
interface TableParts<TRow> {
  readonly layoutOver: (
    parts: LayoutParts<TRow>
  ) => Signal<ColumnLayout<TRow> | undefined>;
  readonly searchOver: (
    search: Signal<string>,
    setSearch: (term: string) => void,
    labels: Signal<Required<TableLabels>>
  ) => () => SearchField | undefined;
  readonly drawnCount?: Signal<number | undefined>;
}

function dataTableWith<TRow>(
  options: DataTableOptions<TRow>,
  injector: Injector,
  { layoutOver, searchOver, drawnCount }: TableParts<TRow>
): DataTable<TRow> {
  const { source, rowKey } = options;

  const dir = computed(() => readMaybe(options.dir ?? "ltr"));
  const isMobile = computed(() => readMaybe(options.forceMobile ?? false));
  const columnWidths = computed(
    () => options.columnWidths && readMaybe(options.columnWidths)
  );

  const features = computed(() =>
    tableFeaturesOf(injector, readMaybe(options.features))
  );
  const featureOptions = computed(() => featureOptionsOf(features()));
  const groupedHeaderPlan = computed(
    () =>
      resolveAssembly<TRow>(
        featureOptions().assembly as Partial<AssemblyFns<TRow>> | undefined
      ).groupedHeaderPlan
  );
  const labels = computed(() =>
    resolveTableLabels(
      options.labels && readMaybe(options.labels),
      featureLabelsOf(features())
    )
  );
  const featureHost = featureHostFor(injector, options.features);
  const tree = computed(() => flattenColumns(readMaybe(options.columns)));
  const columnGroups = computed(() => tree().groups);
  const collapsibleGroups = computed(
    () => featureOptions().collapsibleColumnGroups === true
  );
  const allColumns = computed(() => {
    const templates = options.cellTemplates?.() ?? [];
    const declared = tree().leaves.map((column) => {
      if (column.cell) return column;
      const template = templates.find(
        (candidate) => candidate.key() === column.key
      );
      if (!template) return column;
      // The source reads the column as declared, without the template.
      cellsDrawnOutside([column]);
      return {
        ...column,
        cell: template.template as TemplateRef<CellContext<TRow>>,
      };
    });
    return resolveColumns(
      declared,
      options.locale && readMaybe(options.locale)
    );
  });

  // Duplicate keys corrupt sorting, selection and column layout — every
  // feature targets columns by key. A production build drops the check.
  if (ngDevMode) {
    effect(
      () => {
        warnDuplicateColumnKeys(allColumns());
      },
      { injector }
    );
  }

  const liveLayout = layoutOver({
    allColumns,
    columnGroups,
    get collapsible() {
      return collapsibleGroups();
    },
  });
  // Without a layout feature the columns stay as declared.
  const declaredLayout = computed((): ColumnLayout<TRow> =>
    declaredColumnLayout(allColumns())
  );
  const layout = computed(() => liveLayout() ?? declaredLayout());
  // The scroll box's width, reported by the desktop table while it is needed.
  const boxWidth = signal<number | undefined>(undefined);
  const shownColumns = computed(() =>
    visibleColumns(
      layout().visibleColumns as ColumnDef<TRow>[],
      isMobile() ? "mobile" : "desktop"
    )
  );
  // The same list while the same columns fit: a box that is resized keeps
  // the rows as they are drawn.
  const columns = computed(
    () =>
      // A card gives each column a line of its own, so it keeps them all.
      isMobile()
        ? shownColumns()
        : responsiveColumns({
            columns: shownColumns(),
            available: boxWidth(),
            widths: widths(),
          }).columns,
    { equal: sameItems }
  );
  const columnIndices = computed(
    () => new Map(columns().map((column, index) => [column.key, index]))
  );
  // A width the user dragged lives in the layout; the host's own widths win.
  const widths = computed(() => ({
    ...layout().state.widths,
    ...columnWidths(),
  }));
  const fitColumns = computed(
    () =>
      readMaybe(options.fitColumns ?? false) ||
      featureOptions().fitColumns === true
  );
  const flexShares = computed(() =>
    columnFlexShares({
      columns: columns(),
      fitColumns: fitColumns(),
      widths: widths(),
    })
  );
  // A minimum width that holds every sized column and the measured rails, so
  // the widths hold and the table scrolls sideways instead of squeezing
  // them; fitted when asked.
  const tableStyle = computed(() =>
    withRailRoom(
      desktopTableStyle(columns(), {
        columnWidths: widths(),
        extraMinWidth: 0,
        fitColumns: fitColumns(),
      })
    )
  );
  const sizing = computed(() => ({
    flexShares: flexShares(),
    columnWidths: widths(),
  }));
  // Pins that would cover each other in the scroll box stand down.
  const pinOffset = computed(() =>
    layout().drawing?.fittedPins(
      columns(),
      layout().pinOffset,
      widths(),
      boxWidth()
    )
  );
  /** A pinned column's mark and sticky style, over the cell's own style. */
  const pinAttrs = (
    key: string,
    header: boolean,
    style: CssProperties | undefined
  ): Attrs => {
    const offset = pinOffset()?.(key);
    const { drawing, state } = layout();
    return {
      "data-pinned": offset?.side,
      style: {
        ...style,
        ...drawing?.pinStyle(offset, state.pinned, header),
      },
    };
  };

  const sizeToContent = (
    root: Element | null,
    keys: readonly string[]
  ): void => {
    layout().drawing?.autoSize(root, keys, layout().setWidth);
  };

  const search = computed(() => source().search);
  const commitTerm = (term: string): void => {
    source().setSearch(term);
  };
  const searchField = searchOver(search, commitTerm, labels);
  const setSearch = (term: string): void => {
    const field = searchField();
    if (field) field.commit(term);
    else commitTerm(term.trim());
  };

  const windowStart = computed(() => sourceWindowStart(source()));
  // A server that groups may answer with counts alone: lines, and no rows.
  const lineCount = computed(
    () => source().rows.length || (drawnCount?.() ?? 0)
  );
  const isEmpty = computed(() => lineCount() === 0 && !source().isLoading);
  /**
   * Whether the rendered rows are a slice of the dataset — a page, or a
   * window. A reader counts the rows it can reach, so a slice states the
   * real size.
   */
  const windowed = computed(() => source().total > source().rows.length);
  const canLoadMore = computed(
    () =>
      bodyCanLoadMore({
        isPaged: source().paginationMode === "paged",
        source: source(),
      }) && source().hasNextPage === true
  );
  const loadMore = (): void => {
    fetchNextBodyPage(source());
  };
  const loadMoreSentinel = watchLoadMore(
    canLoadMore,
    computed(() => drawnCount?.() ?? source().rows.length),
    loadMore,
    injector
  );
  // Rows a table holds itself come at once: only their count changes.
  const loadingMore = computed(() => ({
    busy: source().isFetchingNextPage === true,
    count: source().rows.length,
  }));
  const holdLoadMoreFocus = keepingBusyFocus(
    () => loadingMore().busy,
    injector
  );
  const goToPage = keepingPagerFocus((page) => {
    source().setPage(page);
  }, injector);
  const statusAnnouncement = trackTableStatus(
    source,
    labels,
    allColumns,
    injector
  );

  const slotFills = computed(() => featureSlotFillsOf(features()));
  const rowSelected = (row: TRow): boolean | undefined =>
    options.selection?.isSelected(selectionIdOf(featureOptions(), rowKey)(row));

  const toggleSort = (key: string): void => {
    const current = source();
    current.setSortLevels(nextSortLevels(current.sortLevels, key));
  };

  const cellAttrsOf = (column: ColumnDef<TRow>): Attrs => {
    const attributes = cellAttributes(column, sizing());
    return {
      ...attributes,
      ...gridCellAttributes(
        {
          enabled: false,
          columnsWindowed: featureOptions().virtualizeColumns === true,
          active: null,
          firstRowIndex: windowStart(),
          range: null,
          fillPreview: null,
        },
        {
          row: 0,
          col: columnIndices().get(column.key) ?? -1,
        }
      ),
      ...pinAttrs(column.key, false, attributes.style),
    };
  };
  // A cell reads its record on every check, so a column's cells share one
  // until something the record is made of changes.
  const heldCellAttrs = computed(
    () => new Map(columns().map((column) => [column, cellAttrsOf(column)]))
  );
  return {
    source,
    rows: computed(() => source().rows),
    isEmpty,
    columns,
    allColumns,
    columnGroups,
    groupedHeaderPlan,
    headerPlan: computed(() =>
      groupedHeaderPlan()(
        columns(),
        layout().state.collapsedGroups ?? [],
        collapsibleGroups(),
        columnGroups()
      )
    ),
    layout,
    get canRenameColumns() {
      return options.onColumnRename !== undefined;
    },
    isMobile,
    labels,
    dir,
    pagination: computed(() => {
      const { page, limit, total, pageCount } = source();
      return computePagination({ page, limit, total, pageCount });
    }),
    sortLevels: computed(() => source().sortLevels),
    sortByOptions: computed(() => deriveSortByOptions(columns())),
    search,
    searchValue: computed(() => searchField()?.value() ?? search()),
    bodyRegion: computed(() =>
      chromeBodyRegion({
        isLoading: source().isLoading,
        rowCount: lineCount(),
        isEmpty: isEmpty(),
        isMobile: isMobile(),
      })
    ),
    emptyVariant: computed(() =>
      chromeEmptyVariant({
        activeFilterCount: options.activeFilterCount?.() ?? 0,
        extra: source().extra,
        search: source().search,
      })
    ),
    showFooter: computed(() =>
      chromeShowFooter(source(), options.pager && readMaybe(options.pager))
    ),
    pagerSlots: computed(() => {
      const { safePage, totalPages } = computePagination(source());
      return paginationSlots(safePage, totalPages);
    }),
    pageSizeOptions: computed(() =>
      pageSizeOptions([source().limit, source().defaultLimit])
    ),
    paging: computed((): PaginationControl => {
      const current = source();
      const { safePage, totalPages, fromIndex, toIndex } =
        computePagination(current);
      return {
        ready: true,
        page: safePage,
        totalPages,
        limit: current.limit,
        defaultLimit: current.defaultLimit,
        pageSizeOptions: pageSizeOptions([current.limit, current.defaultLimit]),
        total: current.total,
        fromIndex,
        toIndex,
        onPageChange: goToPage,
        onLimitChange: (limit) => current.setLimit(limit),
      };
    }),
    canLoadMore,
    windowStart,
    statusAnnouncement: statusAnnouncement.asReadonly(),
    announce: (message) => {
      statusAnnouncement.set(message);
    },
    errorState: computed(() => tableErrorState(source())),
    isRefreshing: computed(() => chromeIsRefreshing(source())),
    get featureHost() {
      return featureHost();
    },
    featureState: createFeatureState(),
    get featureOptions() {
      return featureOptions();
    },
    get slotFills() {
      return slotFills();
    },
    hasSlot: (slot) => slotFills().has(slot.id),
    toggleSort,
    setSearch,
    setSearchValue: (text) => {
      const field = searchField();
      if (field) field.setValue(text);
      else setSearch(text);
    },
    setPage: (page) => {
      source().setPage(page);
    },
    setLimit: (limit) => {
      source().setLimit(limit);
    },
    loadMore,
    autoSizeColumns: (root) => {
      sizeToContent(
        root,
        columns().map((column) => column.key)
      );
    },
    autoSizeColumn: (root, key) => {
      sizeToContent(root, [key]);
    },
    clearFilters: () => {
      clearChromeFilters(source(), options.onClearFilters);
    },
    clearSearchAndFilters: () => {
      clearSearchAndFilters(source(), setSearch, options.onClearFilters);
    },
    rowKey,
    cellValue: (column, row) => columnValue(column, row) ?? null,
    reportPinBoxWidth: (px) => {
      boxWidth.set(px);
    },
    tableAttrs: () => ({
      ...tableAttributes(
        dir(),
        (options.tableLabel && readMaybe(options.tableLabel)) ?? labels().table
      ),
      ...gridContainerAttributes({
        enabled: false,
        windowed: windowed(),
        columnsWindowed: featureOptions().virtualizeColumns === true,
        rowCount: source().total,
        colCount: columns().length,
      }),
      style: tableStyle(),
    }),
    headerRowAttrs: () => headerRowAttributes(),
    headerCellAttrs: (column) => {
      const { sortLevels } = source();
      const attributes = headerCellAttributes(column, { sortLevels }, sizing());
      return {
        ...attributes,
        ...gridColumnHeaderAttributes(
          {
            enabled: false,
            columnsWindowed: featureOptions().virtualizeColumns === true,
          },
          columnIndices().get(column.key) ?? -1
        ),
        ...pinAttrs(column.key, true, attributes.style),
      };
    },
    sortButtonAttrs: (column) =>
      sortButtonAttributes(column, {
        sortLevels: source().sortLevels,
        sortByLabel: labels().sortBy,
        multiSort:
          options.multiSort === true || featureOptions().multiSort === true,
        toggleSort,
        toggleSortLevel: (key) => {
          source().toggleSortLevel(key);
        },
      }),
    rowAttrs: (row, index) => {
      const id = rowKey(row);
      const selected = rowSelected(row);
      return {
        ...rowAttributes(id, index, selected),
        "data-selected": selected === true ? "" : undefined,
        ...gridRowAttributes(
          { enabled: false, windowed: windowed() },
          windowStart() + index
        ),
        "data-stagger": "",
      };
    },
    cellAttrs: (column) => heldCellAttrs().get(column) ?? cellAttrsOf(column),
    loadMoreAttrs: () => ({ ref: loadMoreSentinel }),
    loadMoreButtonAttrs: () => ({
      type: "button",
      disabled: source().isFetchingNextPage === true,
      onClick: () => {
        holdLoadMoreFocus();
        loadMore();
      },
    }),
    cardAttrs: (row, index) => {
      const id = rowKey(row);
      const setSize = cardSetSize(source(), windowStart());
      const partial = setSize > source().rows.length;
      return {
        "data-adapttable-part": "card",
        "data-row-id": id,
        "data-index": index,
        "data-selected": rowSelected(row) ? "" : undefined,
        "data-stagger": "",
        // A windowed list has only a slice of its items in the DOM, so each
        // one states where it sits; a complete list is simply counted.
        ...cardPositionAttributes(setSize, windowStart() + index, partial),
      };
    },
    searchInputAttrs: () => searchField()?.attrs() ?? {},
  };
}

/**
 * Load the next rows once the load-more area comes within 200px of the
 * viewport. The observer re-arms whenever more rows are drawn, so a page
 * too short to push the area away keeps loading until it fills or the rows
 * run out.
 *
 * @returns The `ref` that hands the area's element to the watcher.
 */
function watchLoadMore(
  enabled: Signal<boolean>,
  rowCount: Signal<number>,
  loadMore: () => void,
  injector: Injector
): (element: HTMLElement | null) => void {
  const element = signal<HTMLElement | null>(null);
  effect(
    (onCleanup) => {
      const target = element();
      rowCount();
      if (!target || !enabled()) return;
      if (typeof IntersectionObserver === "undefined") return;
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) loadMore();
        },
        { rootMargin: "200px" }
      );
      observer.observe(target);
      onCleanup(() => {
        observer.disconnect();
      });
    },
    { injector }
  );
  return (target) => {
    element.set(target);
  };
}

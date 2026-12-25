/** Destructurable readonly projections and stable actions, with no rendered UI. */
import {
  type Direction,
  pageSizeOptions,
  type SortByOption,
  type TableLabels,
  type TableSource,
  visibleColumns,
} from "@adapttable/core";
import {
  applyColumnNames,
  type AssemblyFns,
  bodyCanLoadMore,
  cellAttributes,
  cellsDrawnOutside,
  chromeBodyRegion,
  chromeEmptyVariant,
  chromeIsRefreshing,
  chromeShowFooter,
  clearChromeFilters,
  clearSearchAndFilters,
  columnFlexShares,
  columnValue,
  computePagination,
  declaredColumnLayout,
  devWarn,
  fetchNextBodyPage,
  gridContainerAttributes,
  gridRowAttributes,
  headerCellAttributes,
  headerRowAttributes,
  type MeasuredRailWidths,
  nextSort,
  observeScrollBoxWidth,
  paginationSlots,
  PIN_Z,
  resolveAssembly,
  resolveTableLabels,
  resolveTableStatus,
  responsiveColumns,
  rowAttributes,
  rowClickProps,
  SCROLLED_CELL_STYLE,
  sortButtonAttributes,
  sourceWindowStart,
  tableAttributes,
  tableErrorState,
  type TableStatusSignature,
  warnDuplicateColumnKeys,
  warnUnappliedColumnLayout,
} from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  getCurrentInstance,
  type MaybeRefOrGetter,
  shallowReadonly,
  type ShallowRef,
  shallowRef,
  toValue,
  watch,
  watchEffect,
} from "vue";

import { elementRef, toVueAttrs } from "./attrs";
import {
  type ColumnDef,
  type ColumnInput,
  flattenColumns,
  resolveColumns,
} from "./columnDef";
import type { ColumnLayout, ColumnLayoutOptions } from "./columns/columnLayout";
import { LAYOUT_MEASURES, type MeasuredLayout } from "./columns/layoutMeasures";
import { CARD_PARTS, type CardParts } from "./features/cardParts";
import {
  type SearchField,
  type SearchFieldOptions,
  useSearchField,
} from "./features/searchParts";
import { keptByRow } from "./rows/keptByRow";
import type { RowSelection } from "./selection/selection";
import { useViewportMobile } from "./source/sourceLifecycle";
import {
  type MaybeRefOrGetterOptional,
  requireScope,
  useOptionFields,
  useScopeActivity,
} from "./store";
export interface UseDataTableOptions<TRow> extends ColumnLayoutOptions {
  /**
   * The live column layout, from a layout feature or `useColumnLayout`: it
   * applies the hidden columns, order, pins and widths of `columnLayout` or
   * `defaultColumnLayout`. Without it the table draws the declared columns
   * and reads only the display names of a passed layout.
   */
  readonly liveColumnLayout?: MaybeRefOrGetterOptional<ColumnLayout<TRow>>;
  readonly source: MaybeRefOrGetter<TableSource<TRow>>;
  readonly columns: MaybeRefOrGetter<readonly ColumnInput<TRow>[]>;
  readonly rowKey: (row: TRow) => string;
  readonly tableLabel?: MaybeRefOrGetterOptional<string>;
  readonly labels?: MaybeRefOrGetterOptional<TableLabels>;
  /** `false` leaves the built-in pager out; the table keeps paging. */
  readonly pager?: MaybeRefOrGetterOptional<boolean>;
  /** The strings the composed features draw, merged over the base strings. */
  readonly featureLabels?: readonly Partial<TableLabels>[];
  readonly dir?: MaybeRefOrGetter<Direction>;
  readonly forceMobile?: MaybeRefOrGetter<boolean>;
  readonly mobileBreakpoint?: MaybeRefOrGetterOptional<number>;
  /**
   * What the toolbar's sort select offers, on any layout. Without it, cards
   * offer the sortable columns and a desktop table draws no select.
   */
  readonly sortByOptions?: readonly SortByOption[];
  readonly locale?: MaybeRefOrGetterOptional<string>;
  readonly searchDebounceMs?: number;
  /** Stick the header while the body scrolls. Inside `maxHeight`, it sticks at 0. */
  readonly stickyHeader?: MaybeRefOrGetterOptional<boolean>;
  /** Page offset for a sticky header, in pixels. Ignored inside a scroll box. */
  readonly stickyTop?: MaybeRefOrGetterOptional<number>;
  /**
   * Scroll the page back to the table's top when the search, sort, filters or
   * page change while that top is out of view. Defaults to true.
   */
  readonly scrollToTopOnChange?: boolean;
  /** Space left above the table after scrolling back, in pixels. Defaults to 8. */
  readonly scrollTopGap?: number;
  /** The search box's placeholder. Defaults to the `searchPlaceholder` label. */
  readonly searchPlaceholder?: MaybeRefOrGetterOptional<string>;
  readonly multiSort?: MaybeRefOrGetter<boolean>;
  readonly fitColumns?: MaybeRefOrGetter<boolean>;
  readonly columnWidths?: MaybeRefOrGetterOptional<
    Readonly<Record<string, number>>
  >;
  readonly collapsibleColumnGroups?: MaybeRefOrGetter<boolean>;
  /** Assembly the composed features supply, such as the column-group header planner. */
  readonly assembly?: Partial<AssemblyFns<TRow>>;
  readonly selection?: RowSelection;
  readonly activeFilterCount?: MaybeRefOrGetter<number>;
  readonly onClearFilters?: () => void;
  /** Activate a row by clicking its body, Enter or Space. */
  readonly onRowClick?: (row: TRow) => void;
  /**
   * How many items the body draws, while that is not one for each loaded row:
   * the open rows of a tree. A page that draws nothing new, such as the
   * children of a closed row, does not load the page after it.
   */
  readonly drawnCount?: MaybeRefOrGetterOptional<number>;
  /** Called with the rows the table holds whenever they change, first load included. */
  readonly onRowsChange?: (rows: readonly TRow[]) => void;
  /** Called when the pointer enters a desktop row, to warm what a click would load. */
  readonly prefetch?: (row: TRow) => void;
  /** Live changed-cell reader, such as `useChangedCellFlash().isFlashing`. */
  readonly isCellFlashing?: (rowId: string, columnKey: string) => boolean;
}
/**
 * Warned when `collapsibleColumnGroups` is set and no feature draws the group
 * headers, or none brings the layout that keeps which groups are closed.
 */
export const COLLAPSIBLE_GROUPS_WITHOUT_FEATURE =
  "collapsibleColumnGroups is set but the collapsibleColumnGroups() feature is not composed, so the group headers draw no collapse toggle. Add collapsibleColumnGroups() to features.";
export function useDataTable<TRow>(
  input: MaybeRefOrGetter<UseDataTableOptions<TRow>>
): UseDataTableResult<TRow> {
  return useTableModel(input, {
    cards: () => CARD_PARTS,
    search: (make) => shallowRef(make(useSearchField)),
  });
}

/** The code a table's features bring to it; the headless table has it all. */
export interface TableModelParts {
  /** What draws the rows as cards, when something does. */
  readonly cards: () => CardParts | undefined;
  /** Makes the search field's text once something brings the code for it. */
  readonly search: (
    make: (use: (options: SearchFieldOptions) => SearchField) => SearchField
  ) => Readonly<ShallowRef<SearchField | undefined>>;
}

/**
 * The table's model over the parts it is given.
 *
 * @param input - See {@link UseDataTableOptions}.
 * @param parts - The optional code, read when it is needed.
 */
export function useTableModel<TRow>(
  input: MaybeRefOrGetter<UseDataTableOptions<TRow>>,
  parts: TableModelParts
) {
  requireScope("useDataTable");
  // Read option by option: a change to one option reaches its readers only.
  const options = useOptionFields(() => toValue(input));
  const active = useScopeActivity();
  const source = computed(() => toValue(options.value.source));
  const rows = computed(() => source.value.rows);
  const labels = computed(() => {
    const host = toValue<TableLabels | undefined>(options.value.labels);
    const placeholder = toValue(options.value.searchPlaceholder);
    return resolveTableLabels(
      placeholder === undefined
        ? host
        : { ...host, searchPlaceholder: placeholder },
      options.value.featureLabels
    );
  });
  const dir = computed(() => toValue(options.value.dir) ?? "ltr");
  const isMobile = useViewportMobile(options);
  const columnInputs = computed(() => toValue(options.value.columns));
  const columnLocale = computed(() => toValue(options.value.locale));
  const flattened = computed(() => flattenColumns(columnInputs.value));
  const columnGroups = computed(() => flattened.value.groups);
  const instance = getCurrentInstance();
  const allColumns = computed(() => {
    const { leaves } = flattened.value;
    // The table's `cell` slot draws every column that has no `cell` of its own.
    if (instance?.slots.cell) cellsDrawnOutside(leaves);
    return resolveColumns(leaves, columnLocale.value);
  });
  watch(
    allColumns,
    (columns) => {
      warnDuplicateColumnKeys(columns);
    },
    { immediate: true, flush: "sync" }
  );
  const groupsCollapse = computed(
    () => toValue(options.value.collapsibleColumnGroups) ?? false
  );
  const groupedHeaderPlan = computed(
    () => resolveAssembly<TRow>(options.value.assembly).groupedHeaderPlan
  );
  watch(
    () =>
      groupsCollapse.value &&
      options.value.assembly?.groupedHeaderPlan === undefined,
    (orphaned) => {
      if (orphaned) devWarn(COLLAPSIBLE_GROUPS_WITHOUT_FEATURE);
    },
    { immediate: true }
  );
  // Without a layout feature the columns stay as declared, under the display
  // names of the layout the table was given.
  const passedLayout = computed(
    () =>
      toValue(options.value.columnLayout) ?? options.value.defaultColumnLayout
  );
  const passedNames = computed(() => passedLayout.value?.names);
  const declaredLayout = computed((): ColumnLayout<TRow> =>
    declaredColumnLayout(applyColumnNames(allColumns.value, passedNames.value))
  );
  const liveLayout = computed(() => toValue(options.value.liveColumnLayout));
  // After the first render, once every feature has mounted: a layout that no
  // feature applies is known then and not before.
  watchEffect(
    () => {
      if (liveLayout.value !== undefined) return;
      warnUnappliedColumnLayout(passedLayout.value);
      if (groupsCollapse.value) devWarn(COLLAPSIBLE_GROUPS_WITHOUT_FEATURE);
    },
    { flush: "post" }
  );
  // What a live layout brings to measure and place its columns with.
  const measures = computed(
    () => (liveLayout.value as MeasuredLayout | undefined)?.[LAYOUT_MEASURES]
  );
  const authoredLayout = computed(
    () => liveLayout.value ?? declaredLayout.value
  );
  /**
   * The reader's columns in order, with the ones hidden for this device: a
   * file is the same on a phone and on a desktop.
   */
  const arrangedColumns = computed(() => authoredLayout.value.visibleColumns);
  // The scroll box's width while something depends on it: pins that do not fit
  // stand down, and columns with a `responsivePriority` are given up.
  const boxWidth = shallowRef<number | undefined>(undefined);
  const effectiveColumns = computed(() => {
    const authored = authoredLayout.value;
    const columnWidths = {
      ...authored.state.widths,
      ...toValue(options.value.columnWidths),
    };
    const { columns } = responsiveColumns({
      columns: visibleColumns(
        authored.visibleColumns,
        isMobile.value ? "mobile" : "desktop"
      ),
      // Cards have room for every field.
      available: isMobile.value ? undefined : boxWidth.value,
      widths: columnWidths,
    });
    const insets = measures.value?.pinInsets(
      columns,
      { pinned: authored.state.pinned, widths: columnWidths },
      boxWidth.value
    );
    const layout: ColumnLayout<TRow> = {
      ...authored,
      visibleColumns: columns,
      pinOffset: (key) => insets?.get(key),
    };
    return {
      layout,
      sizing: {
        columnWidths,
        flexShares: columnFlexShares({
          columns,
          widths: columnWidths,
          fitColumns: toValue(options.value.fitColumns) ?? false,
        }),
      },
    };
  });
  const layout = computed(() => effectiveColumns.value.layout);
  const columns = computed(() => layout.value.visibleColumns);
  const sizing = computed(() => effectiveColumns.value.sizing);
  const columnWidths = computed<Readonly<Record<string, number>>>(
    () => sizing.value.columnWidths
  );
  const rowKey = (row: TRow): string => options.value.rowKey(row);
  /**
   * A row's click attributes, the same object on every read, so a row is not
   * drawn again for them. The host's handler is read when the row is clicked.
   */
  const keptClickProps = keptByRow((row: TRow, index) =>
    rowClickProps(row, (clicked) => options.value.onRowClick?.(clicked), index)
  );
  const clickProps = (row: TRow, index: number) =>
    options.value.onRowClick ? keptClickProps(row, index) : undefined;
  /** A row's pointer handler, kept like its click attributes. */
  const keptPrefetch = keptByRow((row: TRow) => ({
    onMouseEnter: () => options.value.prefetch?.(row),
  }));
  // Told once the table is live, so a server render tells nothing, and once
  // for each list of rows.
  let told: readonly TRow[] | undefined;
  watch(
    [active, rows],
    ([live, current]) => {
      if (!live || current === told) return;
      told = current;
      options.value.onRowsChange?.(current);
    },
    { immediate: true }
  );
  const derivedSortOptions = computed(
    () => parts.cards()?.deriveSortOptions(columns.value) ?? []
  );
  const search = computed(() => source.value.search);
  const searchField = parts.search((use) =>
    use({
      committed: () => search.value,
      resets: [() => source.value.tableEngine, () => source.value.setSearch],
      setSearch: (value) => source.value.setSearch(value),
      delayMs: () => options.value.searchDebounceMs,
      active: () => active.value,
    })
  );
  const searchValue = computed(
    () => searchField.value?.value.value ?? search.value
  );
  const setSearch = (value: string): void => {
    if (searchField.value) searchField.value.commit(value);
    else source.value.setSearch(value);
  };
  const setSearchValue = (value: string): void => {
    if (searchField.value) searchField.value.setValue(value);
    else source.value.setSearch(value);
  };
  const windowStart = computed(() => sourceWindowStart(source.value));
  const windowed = computed(() => source.value.total > rows.value.length);
  const isEmpty = computed(() => !rows.value.length && !source.value.isLoading);
  const canLoadMore = computed(
    () =>
      bodyCanLoadMore({
        isPaged: source.value.paginationMode === "paged",
        source: source.value,
      }) && source.value.hasNextPage === true
  );
  const loadMore = (): void => {
    fetchNextBodyPage(source.value);
  };
  const loadMoreElement = shallowRef<Element | null>(null);
  const drawnCount = () => toValue(options.value.drawnCount);
  watch(
    [
      loadMoreElement,
      canLoadMore,
      () => drawnCount() ?? rows.value.length,
      active,
      // Another source asks anew. A body that draws fewer rows than it loads
      // counts them instead: a source may be new with every page.
      () => (drawnCount() === undefined ? source.value.fetchNextPage : null),
      () => (drawnCount() === undefined ? source.value.tableEngine : null),
    ],
    ([element, enabled, , mounted], _previous, onCleanup) => {
      if (
        !element ||
        !enabled ||
        !mounted ||
        typeof IntersectionObserver === "undefined"
      )
        return;
      let live = true;
      const observer = new IntersectionObserver(
        (entries) => {
          if (
            live &&
            active.value &&
            entries.some((entry) => entry.isIntersecting)
          )
            loadMore();
        },
        { rootMargin: "200px" }
      );
      observer.observe(element);
      onCleanup(() => {
        live = false;
        observer.disconnect();
      });
    },
    { flush: "post" }
  );
  const loadMoreRef = elementRef((element: Element | null): void => {
    loadMoreElement.value = element;
  });
  let signature: TableStatusSignature | undefined;
  const statusAnnouncement = shallowRef("");
  watchEffect(() => {
    const current = source.value;
    const next = resolveTableStatus(
      {
        labels: labels.value,
        total: current.total,
        pageCount: current.pageCount,
        shown: current.rows.length,
        page: current.page,
        limit: current.limit,
        paged: current.paginationMode === "paged",
        sortBy: current.sortBy,
        sortDir: current.sortDir,
        sortLevels: current.sortLevels,
        columnName: (key) =>
          allColumns.value.find((column) => column.key === key)?.header,
      },
      signature
    );
    signature = next.signature;
    statusAnnouncement.value = next.announcement;
  });
  const toggleSort = (
    key: string,
    event?: { readonly shiftKey?: boolean }
  ): void => {
    const current = source.value;
    if (toValue(options.value.multiSort) && event?.shiftKey) {
      current.toggleSortLevel(key);
      return;
    }
    const next = nextSort({ key: current.sortBy, dir: current.sortDir }, key);
    current.setSort(next.key, next.dir);
  };
  // Pinned columns sit past the rails (expand, reorder, selection, actions)
  // at their rendered widths, read from the header while anything is pinned.
  const railHead = shallowRef<Element | null>(null);
  const railWidths = shallowRef<MeasuredRailWidths>({});
  // Booleans, so a layout rebuilt for another reason redraws no rail.
  const pinnedSides = {
    start: computed(() =>
      Object.values(layout.value.state.pinned).includes("start")
    ),
    end: computed(() =>
      Object.values(layout.value.state.pinned).includes("end")
    ),
  };
  watch(
    [railHead, () => pinnedSides.start.value || pinnedSides.end.value],
    ([head, pinned], _previous, onCleanup) => {
      if (!head || !pinned) {
        if (Object.keys(railWidths.value).length > 0) railWidths.value = {};
        return;
      }
      const stop = measures.value?.observeRails(head, (widths) => {
        railWidths.value = widths;
      });
      if (stop) onCleanup(stop);
    },
    { flush: "post", immediate: true }
  );
  // The header row is drawn by every desktop table, rails or not: the scroll
  // box around it decides which pins fit and which columns are given up.
  const headerRow = shallowRef<Element | null>(null);
  const holdHeaderRow = elementRef<Element>(
    (row) => {
      headerRow.value = row;
    },
    (component) => (component.$el instanceof Element ? component.$el : null)
  );
  watch(
    [
      headerRow,
      () =>
        pinnedSides.start.value ||
        pinnedSides.end.value ||
        arrangedColumns.value.some(
          (column) => column.responsivePriority !== undefined
        ),
    ],
    ([row, measured], _previous, onCleanup) => {
      if (!row || !measured) {
        boxWidth.value = undefined;
        return;
      }
      onCleanup(
        observeScrollBoxWidth(row, (width) => {
          boxWidth.value = width;
        })
      );
    },
    { flush: "post", immediate: true }
  );
  const railMetrics = computed(() => {
    const measured = railWidths.value;
    return measures.value?.railMetrics({
      expandable: measured.expansion !== undefined,
      showReorder: measured.reorder !== undefined,
      hasSelection: measured.selection !== undefined,
      showActions: measured.actions !== undefined,
      measured,
    });
  });
  // Numbers, so a cell or rail redraws only when its own inset moves.
  const leadStart = computed(() => railMetrics.value?.leads.start ?? 0);
  const leadEnd = computed(() => railMetrics.value?.leads.end ?? 0);
  const railInset = (rail: TableRail): ComputedRef<number> =>
    computed(() => railMetrics.value?.railInsets[rail] ?? 0);
  const railInsets: Readonly<Record<TableRail, ComputedRef<number>>> = {
    expand: railInset("expand"),
    reorder: railInset("reorder"),
    selection: railInset("selection"),
    actions: railInset("actions"),
  };
  // A kit may draw its rail cell as a component; its root is the cell.
  const holdRailHead = elementRef<Element>(
    (cell) => {
      if (cell) railHead.value = cell.closest("thead") ?? cell.parentElement;
    },
    (component) => (component.$el instanceof Element ? component.$el : null)
  );
  const pinStyle = (key: string, header: boolean) =>
    measures.value?.pinnedStyle(
      layout.value.pinOffset(key),
      header ? PIN_Z.headerPinned : PIN_Z.body,
      { start: leadStart.value, end: leadEnd.value }
    ) ??
    (Object.keys(layout.value.state.pinned).length > 0
      ? SCROLLED_CELL_STYLE
      : undefined);
  /** A header cell's sticky-header style, when the header sticks. */
  const headerStickyStyle = () =>
    toValue(options.value.stickyHeader) === true
      ? {
          position: "sticky" as const,
          top: `${toValue(options.value.stickyTop) ?? 0}px`,
          zIndex: PIN_Z.header,
        }
      : undefined;
  /**
   * The row's selected state: what `state` says when it is given, without
   * reading the table's selection; else the table's.
   */
  const rowSelected = (
    row: TRow,
    state: { readonly selected?: boolean } | undefined
  ): boolean | undefined =>
    state ? state.selected : options.value.selection?.isSelected(rowKey(row));
  const readonlySearchValue: Readonly<ShallowRef<string>> =
    shallowReadonly(searchValue);
  const readonlyStatusAnnouncement: Readonly<ShallowRef<string>> =
    shallowReadonly(statusAnnouncement);
  return {
    source,
    rows,
    columns,
    columnWidths,
    allColumns,
    arrangedColumns,
    columnGroups,
    layout,
    labels,
    dir,
    isMobile,
    groupedHeaderPlan,
    headerPlan: computed(() =>
      groupedHeaderPlan.value(
        columns.value,
        layout.value.state.collapsedGroups ?? [],
        // A toggle closes its group through the live layout.
        groupsCollapse.value && liveLayout.value !== undefined,
        columnGroups.value
      )
    ),
    canRenameColumns: computed(
      () => options.value.onColumnRename !== undefined
    ),
    pagination: computed(() => computePagination(source.value)),
    pagerSlots: computed(() => {
      const info = computePagination(source.value);
      return paginationSlots(info.safePage, info.totalPages);
    }),
    pageSizeOptions: computed(() =>
      pageSizeOptions([source.value.limit, source.value.defaultLimit])
    ),
    sortBy: computed(() => source.value.sortBy),
    sortDir: computed(() => source.value.sortDir),
    sortByOptions: derivedSortOptions,
    /** What the toolbar's sort select offers; empty where it is not drawn. */
    toolbarSortOptions: computed(
      () =>
        parts
          .cards()
          ?.toolbarSortOptions(
            options.value.sortByOptions,
            isMobile.value,
            derivedSortOptions.value
          ) ?? []
    ),
    search,
    searchValue: readonlySearchValue,
    isEmpty,
    bodyRegion: computed(() =>
      chromeBodyRegion({
        isLoading: source.value.isLoading,
        rowCount: rows.value.length,
        isEmpty: isEmpty.value,
        isMobile: isMobile.value,
      })
    ),
    emptyVariant: computed(() =>
      chromeEmptyVariant({
        activeFilterCount: toValue(options.value.activeFilterCount) ?? 0,
        extra: source.value.extra,
        search: search.value,
      })
    ),
    showFooter: computed(() =>
      chromeShowFooter(source.value, toValue(options.value.pager))
    ),
    canLoadMore,
    windowStart,
    statusAnnouncement: readonlyStatusAnnouncement,
    /** Say a message in the table's live region. */
    announce: (message: string): void => {
      statusAnnouncement.value = message;
    },
    errorState: computed(() => tableErrorState(source.value)),
    isRefreshing: computed(() => chromeIsRefreshing(source.value)),
    rowKey,
    cellValue: <TValue>(
      column: ColumnDef<TRow, TValue>,
      row: TRow
    ): TValue | undefined => columnValue(column, row),
    toggleSort,
    setSearch,
    setSearchValue,
    setPage: (page: number): void => source.value.setPage(page),
    setLimit: (limit: number): void => source.value.setLimit(limit),
    clearFilters: (): void =>
      clearChromeFilters(source.value, options.value.onClearFilters),
    clearSearchAndFilters: (): void =>
      clearSearchAndFilters(
        source.value,
        setSearch,
        options.value.onClearFilters
      ),
    loadMore,
    autoSizeColumns: (root: HTMLElement | null): void => {
      if (root)
        measures.value?.autoSize(
          root,
          columns.value.map((column) => column.key),
          layout.value.setWidth
        );
    },
    /**
     * Reserved width, in px, of the expand, reorder, selection and actions
     * rails the header renders. The table's min-width adds it to the declared
     * column widths. A rail's rendered width includes whatever spare width
     * the table hands it, so a min-width built from it would widen the table,
     * which widens the rail again; the pin insets read the rendered widths.
     */
    railWidth: computed(() => railMetrics.value?.extraMinWidth ?? 0),
    autoSizeColumn: (root: HTMLElement | null, key: string): void => {
      if (root) measures.value?.autoSize(root, [key], layout.value.setWidth);
    },
    tableAttrs: () =>
      toVueAttrs({
        ...tableAttributesFor(),
        ...gridContainerAttributes({
          enabled: false,
          windowed: windowed.value,
          columnsWindowed: false,
          rowCount: source.value.total,
          colCount: columns.value.length,
        }),
      }),
    headerRowAttrs: () => ({
      ...toVueAttrs(headerRowAttributes()),
      ref: holdHeaderRow,
    }),
    headerCellAttrs: (column: ColumnDef<TRow>) => {
      const attrs = headerCellAttributes(column, source.value, sizing.value);
      const stickyStyle = headerStickyStyle();
      return toVueAttrs({
        ...attrs,
        "data-pinned": layout.value.pinOffset(column.key)?.side,
        "data-sticky": stickyStyle ? "" : undefined,
        style: {
          ...attrs.style,
          ...pinStyle(column.key, true),
          ...stickyStyle,
        },
      });
    },
    /**
     * A rail cell's attributes: sticky past the rails before it while a
     * column is pinned to its edge. A header rail also reports the header,
     * so pinned columns can be placed past the rails' rendered widths.
     */
    railAttrs: (rail: TableRail, header: boolean) => {
      const side = rail === "actions" ? "end" : "start";
      const pinned = pinnedSides[side].value;
      const inset = railInsets[rail].value;
      const stickyStyle = header ? headerStickyStyle() : undefined;
      const pinStyle = measures.value?.pinnedStyle(
        pinned ? { side, inset } : undefined,
        header ? PIN_Z.headerPinned : PIN_Z.body
      );
      // Only what applies, so an unpinned rail renders exactly as the kit
      // draws it.
      const attrs: Record<string, unknown> = {};
      if (header) attrs.ref = holdRailHead;
      if (pinned) attrs["data-pinned"] = side;
      if (stickyStyle) attrs["data-sticky"] = "";
      if (stickyStyle || pinStyle)
        attrs.style = { ...stickyStyle, ...pinStyle };
      return attrs;
    },
    sortButtonAttrs: (column: ColumnDef<TRow>) =>
      toVueAttrs(
        sortButtonAttributes(column, {
          sortLevels: source.value.sortLevels,
          sortByLabel: labels.value.sortBy,
          multiSort: toValue(options.value.multiSort) ?? false,
          toggleSort,
          toggleSortLevel: (key) => source.value.toggleSortLevel(key),
        })
      ),
    rowAttrs: (
      row: TRow,
      index: number,
      state?: { readonly selected?: boolean }
    ) => {
      const click = clickProps(row, index);
      return toVueAttrs({
        ...rowAttributes(rowKey(row), index, rowSelected(row, state)),
        ...gridRowAttributes(
          { enabled: false, windowed: windowed.value },
          windowStart.value + index
        ),
        ...click,
        ...(options.value.prefetch ? keptPrefetch(row, index) : undefined),
        "data-clickable": click ? "" : undefined,
        "data-stagger": "",
      });
    },
    /** Whether a live update to this cell is fresh enough to flash. */
    isCellFlashing: (row: TRow, columnKey: string) =>
      options.value.isCellFlashing?.(rowKey(row), columnKey) === true,
    cellAttrs: (column: ColumnDef<TRow>) => {
      const attrs = cellAttributes(column, sizing.value);
      return toVueAttrs({
        ...attrs,
        "data-pinned": layout.value.pinOffset(column.key)?.side,
        style: { ...attrs.style, ...pinStyle(column.key, false) },
      });
    },
    cardAttrs: (
      row: TRow,
      index: number,
      state?: { readonly selected?: boolean }
    ) => {
      const attributes = parts.cards()?.attributes({
        id: rowKey(row),
        index,
        windowStart: windowStart.value,
        source: source.value,
        click: clickProps(row, index),
        selected: rowSelected(row, state),
      });
      return attributes ? toVueAttrs(attributes) : {};
    },
    searchInputAttrs: () =>
      toVueAttrs(
        searchField.value?.attributes(
          searchValue.value,
          labels.value,
          setSearchValue
        ) ?? {}
      ),
    loadMoreAttrs: () => ({ ref: loadMoreRef }),
    loadMoreButtonAttrs: () => ({
      type: "button" as const,
      disabled: source.value.isFetchingNextPage === true,
      onClick: loadMore,
    }),
  };
  function tableAttributesFor() {
    return tableAttributes(
      dir.value,
      toValue(options.value.tableLabel) ?? labels.value.table
    );
  }
}
export type UseDataTableResult<TRow> = ReturnType<typeof useTableModel<TRow>>;

/**
 * A rail the table draws beside the data columns.
 *
 * @public
 */
export type TableRail = "expand" | "reorder" | "selection" | "actions";

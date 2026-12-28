/**
 * The body of a table whose rows are windowed: which rows, entries or lines
 * of cards are drawn, and the space the others hold open.
 *
 * It ships with the window's arithmetic, so a table that never windows does
 * not load it. The shell reaches it through the slot in `windowMathSlot.ts`.
 */
import {
  type ExtraRow,
  type TableVirtualization,
  type TreeEntry,
} from "@adapttable/core";
import {
  type BodyChrome,
  CARD_LINE_ATTRIBUTE,
  type GroupedFlatEntry,
  VIRTUAL_OVERSCAN,
} from "@adapttable/core/binding";
import {
  bodyWindowKind,
  type CardGrid,
  cardLineEstimate,
  type CardLineItem,
  cardLineMeasure,
  cardLineOf,
  cardLineOverscan,
  cardLineWindow,
  cardRowWindow,
  lastCardLineItem,
  observeCardGrid,
  ONE_CARD_PER_LINE,
  planCardLines,
  resolveBodyVirtualization,
  sameCardGrid,
  windowGroupedEntries,
} from "@adapttable/core/window";
import {
  afterRenderEffect,
  computed,
  effect,
  type Injector,
  type Signal,
  signal,
  untracked,
} from "@angular/core";

import type { VirtualizeImplementation } from "../featureImplementations";

/**
 * How the body draws until the automatic window has a slice: the first
 * screenful over a spacer, or every row.
 */
export type AwaitedWindow = "screenful" | "every";

/**
 * The window the body draws: the flat rows (or a keyed window's spacers)
 * and, while grouping renders, the grouped entries in view.
 */
export interface BodyWindow<TRow> {
  /** The row window — every row when virtualization is off. */
  readonly virtualization: TableVirtualization<TRow>;
  /**
   * Scroll the virtual window to a row, counted among the rows that scroll in
   * the order they are drawn. Absent when the body is not a virtual list.
   */
  readonly scrollToRowIndex?: (index: number) => void;
  /** The grouped entries in the window, while grouping renders. */
  readonly groupingEntries: readonly GroupedFlatEntry<TRow>[] | undefined;
  /** The tree entries in the window, while the rows are a tree. */
  readonly treeEntries: readonly TreeEntry<TRow>[] | undefined;
}

/** What the shell hands over once a table is known to window. */
export interface WindowedBodyInput<TRow> {
  readonly table: {
    readonly bodyRegion: () => unknown;
    readonly isMobile: () => boolean;
    readonly loadMore: () => void;
  };
  readonly virtualizer: VirtualizeImplementation;
  /** A row may open a detail, which is measured with it. */
  readonly expandable: boolean;
  /** The rows that scroll: every row but the pinned ones. */
  readonly scrollRows: Signal<readonly TRow[]>;
  readonly rowKey: (row: TRow) => string;
  /** The body scrolls in a box of its own rather than with the page. */
  readonly inScrollBox: boolean;
  /** The scroll margin the host gave. */
  readonly hostMargin: number | undefined;
  /** Measures where the list starts on the page. */
  readonly measureMargin: (options: {
    readonly enabled: boolean;
    readonly element: () => Element | null;
    readonly injector: Injector;
  }) => Signal<number>;
  readonly scrollBox: () => HTMLElement | null;
  readonly root: () => HTMLElement | null;
  readonly printing: Signal<boolean> | undefined;
  /** What a table that windows by itself draws until the first slice. */
  readonly awaited: Signal<AwaitedWindow | undefined> | undefined;
  /** The open details: a card whose detail is open takes a whole line. */
  readonly rowDetail:
    | Signal<{
        readonly expansion: { readonly isExpanded: (id: string) => boolean };
      }>
    | undefined;
  /** The host's extra rows: the card after one begins a line. */
  readonly extraRows: readonly ExtraRow[] | undefined;
  readonly bodyChrome: Signal<BodyChrome<TRow>>;
  readonly groupEntries: Signal<readonly GroupedFlatEntry<TRow>[] | undefined>;
  readonly treeEntries: Signal<readonly TreeEntry<TRow>[] | undefined>;
  /** Every row, unwindowed. */
  readonly direct: Signal<TableVirtualization<TRow>>;
  /** What the body holds while a slice is awaited. */
  readonly held: () => TableVirtualization<TRow>;
  readonly estimateSize: Signal<(index: number) => number>;
  readonly overscan: number | undefined;
  /** The screen height a server, or a table adopting its page, starts from. */
  readonly initialViewport: number | undefined;
  readonly injector: Injector;
}

/**
 * The windowed body, as the shell's body window.
 *
 * @param input - See {@link WindowedBodyInput}.
 * @returns The rows and entries in view, with the space around them.
 */
export function windowedBody<TRow>(
  input: WindowedBodyInput<TRow>
): Signal<BodyWindow<TRow>> {
  const {
    table,
    virtualizer,
    expandable,
    scrollRows,
    rowKey,
    inScrollBox,
    hostMargin,
    measureMargin,
    scrollBox,
    root,
    printing,
    awaited,
    rowDetail,
    extraRows,
    bodyChrome,
    groupEntries,
    treeEntries,
    direct,
    held,
    estimateSize,
    overscan,
    injector,
  } = input;
  // A window that arrives by itself takes over rows already on the page.
  const initialViewport =
    awaited && untracked(awaited) !== undefined
      ? undefined
      : input.initialViewport;
  // Scrolling the page, a list that starts down the page windows from where
  // it starts; the host's margin wins when it gave one.
  const measuredMargin = measureMargin({
    enabled: !inScrollBox && hostMargin === undefined,
    element: root,
    injector,
  });
  const scrollMargin = computed(() => hostMargin ?? measuredMargin());
  const getScrollElement = inScrollBox ? () => scrollBox() : undefined;
  const onEndReached = (): void => {
    if (!printing?.()) table.loadMore();
  };
  const kind = computed(() => bodyWindowKind(true, bodyChrome()));
  // A card list scrolls a line at a time: several cards share a line where
  // the list is wide enough, so its window counts lines and everything handed
  // on still speaks in entries and rows.
  const cards = computed(() => table.isMobile() && kind() !== "none");
  const grid = signal<CardGrid>(ONE_CARD_PER_LINE);
  const reportGrid = (next: CardGrid): void => {
    if (!sameCardGrid(untracked(grid), next)) grid.set(next);
  };
  // After a render: the list arrives with the first cards.
  afterRenderEffect(
    (onCleanup) => {
      // Read again when the body or its rows change: the list is in the
      // page only once there are cards to draw.
      table.bodyRegion();
      scrollRows();
      const list = cards() ? cardListIn(scrollBox() ?? root()) : null;
      if (list === null) {
        reportGrid(ONE_CARD_PER_LINE);
        return;
      }
      onCleanup(observeCardGrid(list, reportGrid));
    },
    { injector }
  );
  // What is not a card takes a whole line, and so does a card whose detail
  // is open; the card after a separator or a full-width row begins one.
  const cardItems = computed((): readonly CardLineItem[] => {
    if (!cards()) return NO_CARD_ITEMS;
    const detail = rowDetail?.();
    const open = (id: string): boolean =>
      detail?.expansion.isExpanded(id) === true;
    if (kind() === "grouped") {
      return (groupEntries() ?? []).map((entry) => ({
        key: entry.key,
        full: entry.kind !== "row" || open(entry.key),
      }));
    }
    if (kind() === "tree") {
      return (treeEntries() ?? []).map((entry) => ({ key: entry.key }));
    }
    const afterExtra = new Set(
      (extraRows ?? []).flatMap((extra) => extra.beforeRowId ?? [])
    );
    return scrollRows().map((row) => {
      const key = rowKey(row);
      return { key, full: open(key), startsLine: afterExtra.has(key) };
    });
  });
  // A tree draws one card to a line: the indent shows the hierarchy.
  const perLine = computed(() => (kind() === "tree" ? 1 : grid().perLine));
  const lines = computed(() => planCardLines(cardItems(), perLine()));
  const flat = virtualizer.flat<TRow>({
    rows: scrollRows,
    rowKey,
    enabled: computed(() => kind() === "flat" && !cards()),
    expandable,
    estimateSize,
    overscan,
    scrollMargin,
    getScrollElement,
    initialViewport,
    onEndReached,
    injector,
  });
  // Grouped entries and open tree nodes on a desktop, and the lines of any
  // card list.
  const keyed = virtualizer.lines({
    keys: computed(() => {
      if (cards()) return lines().map((line) => line.key);
      return (
        kind() === "tree" ? (treeEntries() ?? []) : (groupEntries() ?? [])
      ).map((entry) => entry.key);
    }),
    enabled: computed(
      () => cards() || kind() === "grouped" || kind() === "tree"
    ),
    estimateSize: computed(() =>
      cards() ? cardLineEstimate(lines(), estimateSize()) : estimateSize()
    ),
    overscan: computed(() =>
      cards()
        ? cardLineOverscan(overscan ?? VIRTUAL_OVERSCAN, perLine())
        : (overscan ?? VIRTUAL_OVERSCAN)
    ),
    scrollMargin,
    gap: computed(() => (cards() ? grid().gap : 0)),
    indexAttribute: computed(() =>
      cards() ? CARD_LINE_ATTRIBUTE : ROW_INDEX_ATTRIBUTE
    ),
    getScrollElement,
    initialViewport,
    onEndReached,
    itemCount: computed(() => (cards() ? cardItems().length : undefined)),
    lastItemOf: (line) => lastCardLineItem(lines(), line) ?? line,
    injector,
  });
  const scrollToItem = (index: number): void => {
    const item =
      untracked(kind) === "grouped"
        ? groupedRowEntry(untracked(groupEntries) ?? [], index)
        : index;
    if (untracked(cards)) {
      const line = cardLineOf(untracked(lines), item);
      if (line >= 0) keyed.scrollToIndex(line);
    } else if (untracked(kind) === "flat") {
      flat.scrollToIndex(item);
    } else if (item >= 0) {
      keyed.scrollToIndex(item);
    }
  };
  // The virtualizer measures a render after it is created. A window that
  // arrived by itself keeps the rows already drawn until that first slice,
  // so no row is unmounted and mounted again on the way. A row asked for
  // in between is scrolled to once the slice is there.
  const sliced = signal(false);
  const sliceReady = computed(
    () =>
      sliced() ||
      (cards()
        ? keyed.virtualization().indices.length > 0
        : flat.virtualization().rows.length > 0) ||
      scrollRows().length === 0
  );
  const awaitsSlice = computed(
    () => awaited?.() !== undefined && kind() === "flat" && !sliceReady()
  );
  let wantedIndex: number | undefined;
  const scrollToRowIndex = (index: number): void => {
    if (untracked(awaitsSlice)) wantedIndex = index;
    else scrollToItem(index);
  };
  if (awaited) {
    effect(
      () => {
        if (!sliceReady()) return;
        untracked(() => {
          sliced.set(true);
          const index = wantedIndex;
          wantedIndex = undefined;
          if (index !== undefined && kind() === "flat") {
            scrollToItem(index);
          }
        });
      },
      { injector }
    );
  }
  // One callback for one plan: a new plan asks every card for its line again.
  const measureLine = computed(() => keyed.virtualization().measureElement);
  const measureCard = computed(() => {
    const measure = measureLine();
    return cards() && measure
      ? cardLineMeasure(measure, lines(), cardItems())
      : undefined;
  });
  return computed(() => {
    const entries = groupEntries();
    const nodes = treeEntries();
    if (printing?.()) {
      return {
        virtualization: direct(),
        scrollToRowIndex: undefined,
        groupingEntries: entries,
        treeEntries: nodes,
      };
    }
    const window = cards()
      ? cardLineWindow(lines(), keyed.virtualization(), measureCard())
      : keyed.virtualization();
    if (cards() && kind() === "flat") {
      return {
        virtualization: awaitsSlice()
          ? held()
          : cardRowWindow(scrollRows(), rowKey, window),
        scrollToRowIndex,
        groupingEntries: entries,
        treeEntries: nodes,
      };
    }
    const resolved = resolveBodyVirtualization(window, flat.virtualization());
    return {
      virtualization: awaitsSlice() ? held() : resolved,
      scrollToRowIndex: kind() === "none" ? undefined : scrollToRowIndex,
      groupingEntries: entries && windowGroupedEntries(entries, window.indices),
      treeEntries: nodes && windowGroupedEntries(nodes, window.indices),
    };
  });
}

/** Where the grouped entries hold the row at `index`, group rows aside. */
function groupedRowEntry(
  entries: readonly { readonly kind: string }[],
  index: number
): number {
  let row = -1;
  return entries.findIndex((entry) => entry.kind === "row" && ++row === index);
}

/** The entries of a card list no line is planned for. */
const NO_CARD_ITEMS: readonly CardLineItem[] = [];

/** The attribute a windowed row states its index in. */
const ROW_INDEX_ATTRIBUTE = "data-index";

/** The card list an element is, or holds. */
function cardListIn(element: Element | null): Element | null {
  const selector = '[data-adapttable-part="cards"]';
  if (element === null) return null;
  return element.matches(selector) ? element : element.querySelector(selector);
}

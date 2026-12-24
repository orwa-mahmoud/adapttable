/**
 * TanStack-backed chrome-body path.
 *
 * Import only from the virtualize feature. The base table graph must not
 * reach this file.
 */

import {
  type KeyedVirtualization,
  type TableVirtualization,
  windowGroupedEntries,
} from "@adapttable/core";
import {
  bodyCanLoadMore,
  CARD_LINE_ATTRIBUTE,
  cardLineEstimate,
  type CardLineItem,
  cardLineMeasure,
  cardLineOf,
  cardLineOverscan,
  cardLineWindow,
  cardRowWindow,
  devWarn,
  entryKeys,
  estimateBodyItemSize,
  isBodyEligible,
  lastCardLineItem,
  materializeWindowRows,
  measureRowDetailAsPair,
  observeTablePrint,
  planCardLines,
  resolveBodyVirtualization,
  rowScrollTarget,
  VIRTUAL_OVERSCAN,
  virtualizeIgnoredOnPage,
  withSourceIndices,
} from "@adapttable/core/binding";
import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import { drawnColumns } from "../chrome/drawnColumns";
import type { TableChrome } from "../chrome/tableChromeContract";
import { useFeatureState } from "../features/featureState";
import { ROW_DETAIL_STATE, ROW_PINNING_STATE } from "../features/stateKeys";
import { useEventCallback } from "../hooks/useEventCallback";
import type { ComposedTableProps } from "../props";
import {
  type BodyChrome,
  type ChromeBodyData,
  NO_ROWS,
  useBodyChrome,
  useBodyLoadMore,
  useFetchNextPage,
  usePinnedScrollRows,
} from "./chromeBodyShared";
import { useCardGrid } from "./useCardGrid";
import { useColumnWindow } from "./useColumnWindow";
import {
  useKeyedVirtualizer,
  useTableVirtualizer,
} from "./useTableVirtualization";
import { useMeasuredWindowScrollMargin } from "./windowScrollMargin";

/**
 * Window virtualization (eligible only for real rows in infinite mode) and
 * the infinite-scroll sentinel. This is the body-data implementation composed
 * by the `virtualize` feature.
 *
 * @public
 */
export function useVirtualChromeBodyData<TRow>(
  chrome: TableChrome<TRow>,
  props: ComposedTableProps<TRow>
): ChromeBodyData<TRow> {
  return useVirtualChromeBody(chrome, props).body;
}

/**
 * {@link useVirtualChromeBodyData}, plus a function that brings one row into
 * the window — what find calls when its walk moves past it.
 */
export function useVirtualChromeBody<TRow>(
  chrome: TableChrome<TRow>,
  props: ComposedTableProps<TRow>,
  /** The scroll box of a body drawn before this window ran. */
  scrollBox: HTMLElement | null = null
): { body: ChromeBodyData<TRow>; scrollToRow: (row: TRow) => void } {
  const { rowKey, virtualize = false } = props;
  const { source } = chrome;
  const bodyChrome = useBodyChrome(chrome);
  if (virtualizeIgnoredOnPage(virtualize, bodyChrome)) {
    devWarn(
      'virtualize only applies in infinite mode — this paged table renders unvirtualized. Pass paginationMode="infinite" to enable it, or group the rows: an expanded page is windowed.'
    );
  }
  const fetchNext = useFetchNextPage(bodyChrome);
  const scrollBoxRef = useRef<HTMLElement | null>(scrollBox);
  const getScrollBox = useCallback(() => scrollBoxRef.current, []);
  // A body drawn beside this window gets a new box after the empty message or
  // the loading view took the old one's place. Before the virtualizers' own
  // effects, which read the box.
  useLayoutEffect(() => {
    if (scrollBox) scrollBoxRef.current = scrollBox;
  }, [scrollBox]);
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const owner = chrome.rootRef.current?.ownerDocument.defaultView;
    if (!owner || (!virtualize && props.virtualizeColumns !== true)) return;
    return observeTablePrint(owner, getScrollBox, (next) => {
      flushSync(() => setPrinting(next));
    });
  }, [chrome.rootRef, getScrollBox, props.virtualizeColumns, virtualize]);
  const inScrollBox = props.maxHeight != null;
  const measureWindowOffset =
    virtualize && !inScrollBox && props.virtualScrollMargin == null;
  const { scrollMargin: measuredScrollMargin, observe: observeWindowList } =
    useMeasuredWindowScrollMargin(measureWindowOffset, chrome.rootRef);
  // The box of a body the window is off for, which draws every row in it.
  const drawsWholeBox = inScrollBox && !virtualize;
  const [wholeBox, setWholeBox] = useState<HTMLElement | null>(null);
  const virtualScrollRef = useCallback(
    (node: HTMLElement | null) => {
      scrollBoxRef.current = node;
      if (drawsWholeBox) setWholeBox(node);
      observeWindowList(node);
    },
    [drawsWholeBox, observeWindowList]
  );
  const groupingArmed = Boolean(bodyChrome.grouping);
  const pinState = useFeatureState(ROW_PINNING_STATE)?.state;
  const partitioned = usePinnedScrollRows(bodyChrome, rowKey);
  const estimateSize = estimateBodyItemSize(
    bodyChrome,
    props,
    partitioned.scroll
  );
  const scrollOpts = {
    overscan: props.virtualOverscan,
    scrollMargin: props.virtualScrollMargin ?? measuredScrollMargin,
    getScrollElement: inScrollBox ? getScrollBox : undefined,
    onEndReached: printing ? undefined : fetchNext,
    estimateSize,
  } as const;

  const {
    groupVirtualization,
    treeVirtualization,
    virtualization,
    scrollToRow,
  } = useBodyWindows(
    bodyChrome,
    props,
    partitioned.scroll,
    scrollOpts,
    chrome.rootRef
  );

  const { grouping, tree } = bodyChrome;
  const groupingEntries =
    printing || !grouping
      ? grouping?.entries
      : windowGroupedEntries(grouping.entries, groupVirtualization.indices);
  const treeEntries =
    printing || !tree
      ? tree?.entries
      : windowGroupedEntries(tree.entries, treeVirtualization.indices);

  const resolvedVirtualization = resolveBodyVirtualization(
    groupingArmed ? groupVirtualization : treeVirtualization,
    virtualization
  );

  const boxVirtual = resolvedVirtualization.enabled && inScrollBox;
  const canLoadMore = !printing && bodyCanLoadMore(bodyChrome, boxVirtual);
  const loadMoreRef = useBodyLoadMore(
    bodyChrome,
    fetchNext,
    canLoadMore,
    wholeBox
  );

  const pinned = chrome.columnLayout.state.pinned;
  const pinnedKeys = useMemo(
    () =>
      new Set(Object.keys(pinned).filter((key) => pinned[key] !== undefined)),
    [pinned]
  );
  const columnWindow = useColumnWindow<TRow>({
    columns: drawnColumns(chrome),
    enabled: props.virtualizeColumns === true,
    widths: chrome.columnLayout.state.widths,
    pinnedKeys,
    getScrollElement: getScrollBox,
  });

  const pinnedVirtualization = useMemo(() => {
    if (printing) {
      return {
        enabled: false,
        rows: materializeWindowRows(partitioned.scroll, rowKey, false, []),
        paddingTop: 0,
        paddingBottom: 0,
      };
    }
    return pinState
      ? withSourceIndices(resolvedVirtualization, source.rows, rowKey)
      : resolvedVirtualization;
  }, [
    partitioned.scroll,
    pinState,
    printing,
    resolvedVirtualization,
    rowKey,
    source.rows,
  ]);

  const body: ChromeBodyData<TRow> = {
    virtualization: pinnedVirtualization,
    groupingEntries,
    treeEntries,
    loadMoreRef,
    canLoadMore,
    virtualScrollRef,
    pinnedTopRows: partitioned.top,
    pinnedBottomRows: partitioned.bottom,
    pinnedSummaryTop: chrome.pinnedRows?.top ?? NO_ROWS,
    pinnedSummaryBottom: chrome.pinnedRows?.bottom ?? NO_ROWS,
    columnWindow: printing ? undefined : columnWindow,
  };
  return { body, scrollToRow };
}

/** The entries of a card list no line is planned for. */
const NO_CARD_ITEMS: readonly CardLineItem[] = [];

/** Joins row ids into one comparable string; no id holds it. */
const ROW_ID_SEPARATOR = "\u0000";

/**
 * A card list's entries as the line planner reads them: the grouped entries,
 * the tree's, or the scrolled rows. Whatever is not a card takes a whole
 * line, and so does a card whose detail is open; the card after a separator
 * or a full-width row begins one.
 *
 * The React Compiler leaves this hook as it is: it reads `rowKey` through a
 * ref while it renders, since only new rows can change what an id is.
 */
function useCardLineItems<TRow>(
  cards: boolean,
  chrome: BodyChrome<TRow>,
  props: ComposedTableProps<TRow>,
  scrollRows: readonly TRow[]
): readonly CardLineItem[] {
  // Read through a ref: a host's inline `rowKey` is a new function on every
  // render, and ids for the same row are stable by contract.
  const rowKeyRef = useRef(props.rowKey);
  rowKeyRef.current = props.rowKey;
  const groups = chrome.grouping?.entries;
  const tree = chrome.grouping ? undefined : chrome.tree?.entries;
  const expandedIds = useFeatureState(ROW_DETAIL_STATE)?.expansion.expandedIds;
  // The rows that follow an extra row, as one string: a host's inline
  // `extraRows` is a new array on every render too.
  const afterExtra = ((cards ? props.extraRows : undefined) ?? [])
    .flatMap((extra) => extra.beforeRowId ?? [])
    .join(ROW_ID_SEPARATOR);
  return useMemo(() => {
    if (!cards) return NO_CARD_ITEMS;
    const rowKey = rowKeyRef.current;
    const open = (id: string): boolean => expandedIds?.has(id) === true;
    if (groups) {
      return groups.map((entry): CardLineItem => ({
        key: entry.key,
        full: entry.kind !== "row" || open(rowKey(entry.row)),
      }));
    }
    if (tree) return tree.map((entry): CardLineItem => ({ key: entry.key }));
    const startsLine = new Set(
      afterExtra === "" ? [] : afterExtra.split(ROW_ID_SEPARATOR)
    );
    return scrollRows.map((row): CardLineItem => {
      const key = rowKey(row);
      return { key, full: open(key), startsLine: startsLine.has(key) };
    });
  }, [afterExtra, cards, expandedIds, groups, scrollRows, tree]);
}

/**
 * The three windows a body can use — grouped entries, tree entries or flat
 * rows, at most one of them armed — and the row scroll over whichever it is.
 *
 * A card list windows by the lines it draws: several cards share a line where
 * the list is wide enough, so the virtualizer counts lines and the windows
 * handed back still speak in entries and rows.
 */
function useBodyWindows<TRow>(
  chrome: BodyChrome<TRow>,
  props: ComposedTableProps<TRow>,
  scrollRows: readonly TRow[],
  scrollOpts: Omit<Parameters<typeof useKeyedVirtualizer>[0], "keys"> & {
    readonly estimateSize: (index: number) => number;
  },
  rootRef: RefObject<Element | null>
): {
  groupVirtualization: KeyedVirtualization;
  treeVirtualization: KeyedVirtualization;
  virtualization: TableVirtualization<TRow>;
  scrollToRow: (row: TRow) => void;
} {
  const { rowKey, virtualize = false } = props;
  const eligible = virtualize && isBodyEligible(chrome);
  const groupingArmed = Boolean(chrome.grouping);
  const treeArmed = Boolean(chrome.tree) && !groupingArmed;
  const groups = chrome.grouping?.entries;
  const tree = chrome.tree?.entries;
  const groupKeys = useMemo(() => entryKeys(groups), [groups]);
  const treeKeys = useMemo(() => entryKeys(tree), [tree]);

  const cards = eligible && chrome.isMobile;
  const grid = useCardGrid(cards, rootRef);
  // A tree draws one card to a line: the indent is what shows the hierarchy.
  const perLine = treeArmed ? 1 : grid.perLine;
  const cardItems = useCardLineItems(cards, chrome, props, scrollRows);
  const lines = useMemo(
    () => planCardLines(cardItems, perLine),
    [cardItems, perLine]
  );
  const lineKeys = useMemo(() => lines.map((line) => line.key), [lines]);

  // Grouped entries on a desktop, and the lines of any card list.
  const keyedWindow = useKeyedVirtualizer({
    ...scrollOpts,
    keys: cards ? lineKeys : groupKeys,
    enabled: eligible && (groupingArmed || cards),
    ...(cards
      ? cardLineOptions(lines, cardItems.length, {
          perLine,
          gap: grid.gap,
          overscan: props.virtualOverscan,
          estimateSize: scrollOpts.estimateSize,
        })
      : undefined),
  });
  const treeWindow = useKeyedVirtualizer({
    keys: treeKeys,
    enabled: eligible && treeArmed && !cards,
    ...scrollOpts,
  });
  const flatWindow = useTableVirtualizer({
    rows: scrollRows,
    rowKey,
    enabled: eligible && !groupingArmed && !treeArmed && !cards,
    expandable: measureRowDetailAsPair(chrome.isMobile, props.renderRowDetail),
    ...scrollOpts,
  });

  const cardWindow = useCardWindow(
    cards,
    lines,
    cardItems,
    keyedWindow.virtualization
  );
  const flatCards = useFlatCardWindow(
    groupingArmed || treeArmed ? undefined : cardWindow,
    scrollRows,
    rowKey
  );
  const scrollToCard = (index: number): void => {
    const line = cardLineOf(lines, index);
    if (line >= 0) keyedWindow.scrollToIndex(line);
  };

  const cardLines = cardWindow && {
    virtualization: cardWindow,
    scrollToIndex: scrollToCard,
  };
  const groupWindow = cardLines ?? keyedWindow;
  const treeWindowed = treeArmed ? (cardLines ?? treeWindow) : treeWindow;
  const virtualization = flatCards ?? flatWindow.virtualization;
  const scrollToRow = useRowScroll({
    rowKey,
    flat: flatCards
      ? { virtualization, scrollToIndex: scrollToCard, rows: scrollRows }
      : { ...flatWindow, rows: scrollRows },
    keyed: groupingArmed
      ? { ...groupWindow, keys: groupKeys }
      : { ...treeWindowed, keys: treeKeys },
  });
  return {
    groupVirtualization: groupingArmed
      ? groupWindow.virtualization
      : NO_KEYED_WINDOW,
    treeVirtualization: treeWindowed.virtualization,
    virtualization,
    scrollToRow,
  };
}

/** What the virtualizer needs to count a card list's lines. */
function cardLineOptions(
  lines: ReturnType<typeof planCardLines>,
  itemCount: number,
  grid: {
    readonly perLine: number;
    readonly gap: number;
    readonly overscan: number | undefined;
    readonly estimateSize: (index: number) => number;
  }
) {
  return {
    estimateSize: cardLineEstimate(lines, grid.estimateSize),
    overscan: cardLineOverscan(grid.overscan ?? VIRTUAL_OVERSCAN, grid.perLine),
    gap: grid.gap,
    indexAttribute: CARD_LINE_ATTRIBUTE,
    itemCount,
    lastItemOf: (line: number) => lastCardLineItem(lines, line) ?? line,
  };
}

/** The window of a card list, in cards, or nothing for any other body. */
function useCardWindow(
  cards: boolean,
  lines: ReturnType<typeof planCardLines>,
  cardItems: readonly CardLineItem[],
  lineWindow: KeyedVirtualization
): KeyedVirtualization | undefined {
  // One callback for one plan: a new plan asks every card for its line again.
  const measureLine = lineWindow.measureElement;
  const measureCard = useMemo(
    () =>
      cards && measureLine
        ? cardLineMeasure(measureLine, lines, cardItems)
        : undefined,
    [cardItems, cards, lines, measureLine]
  );
  return cards ? cardLineWindow(lines, lineWindow, measureCard) : undefined;
}

/** The rows of a flat card list's window, or nothing for any other body. */
function useFlatCardWindow<TRow>(
  cards: KeyedVirtualization | undefined,
  scrollRows: readonly TRow[],
  rowKey: (row: TRow) => string
): TableVirtualization<TRow> | undefined {
  const firstCard = cards?.indices[0] ?? 0;
  const cardCount = cards?.indices.length ?? 0;
  // The rows of the lines in view are one run, so its start and length name
  // it: the same run hands back the same entries.
  const rows = useMemo(
    () =>
      cardRowWindow(scrollRows, rowKey, {
        enabled: true,
        indices: Array.from(
          { length: cardCount },
          (_, offset) => firstCard + offset
        ),
        paddingTop: 0,
        paddingBottom: 0,
      }).rows,
    [cardCount, firstCard, rowKey, scrollRows]
  );
  if (!cards) return undefined;
  return {
    enabled: cards.enabled,
    rows,
    paddingTop: cards.paddingTop,
    paddingBottom: cards.paddingBottom,
    measureElement: cards.measureElement,
  };
}

/** The window of a keyed list that is not armed. */
const NO_KEYED_WINDOW: KeyedVirtualization = {
  enabled: false,
  indices: [],
  paddingTop: 0,
  paddingBottom: 0,
};

/**
 * Bring one row into the window when it is not rendered: the flat window by
 * the row's index, a grouped or chrome.tree window by its entry key. A row already
 * in the window is left where it is, so a call never fights the reader.
 *
 * The callback is stable and reads the committed window.
 */
function useRowScroll<TRow>(options: {
  rowKey: (row: TRow) => string;
  flat: {
    virtualization: TableVirtualization<TRow>;
    scrollToIndex: (index: number) => void;
    rows: readonly TRow[];
  };
  keyed: {
    virtualization: KeyedVirtualization;
    scrollToIndex: (index: number) => void;
    keys: readonly string[];
  };
}): (row: TRow) => void {
  return useEventCallback((row: TRow) => {
    const { rowKey, flat, keyed } = options;
    const target = rowScrollTarget(row, rowKey, flat, keyed);
    if (!target) return;
    (target.window === "flat" ? flat : keyed).scrollToIndex(target.index);
  });
}

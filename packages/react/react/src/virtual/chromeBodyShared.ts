/**
 * Shared chrome-body types and helpers — no `@tanstack/react-virtual`.
 *
 * The plain path and the virtualize feature both assemble {@link ChromeBodyData}
 * from these. Only {@link ./useVirtualChromeBodyData} may reach TanStack.
 */

import {
  type GroupedFlatEntry,
  type TableVirtualization,
  type TreeEntry,
  type VirtualTableRow,
} from "@adapttable/core";
import {
  bodySentinelCount as coreBodySentinelCount,
  fetchNextBodyPage,
  hasLoadedChildren as coreHasLoadedChildren,
  pinnedScrollRows,
  watchBoxEnd,
} from "@adapttable/core/binding";
import {
  type RefCallback,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
} from "react";

import type { TableChrome } from "../chrome/tableChromeContract";
import { useFeatureState } from "../features/featureState";
import {
  GROUPING_STATE,
  type GroupingState,
  ROW_PINNING_STATE,
  TREE_STATE,
  type TreeState,
} from "../features/stateKeys";
import { useEventCallback } from "../hooks/useEventCallback";
import { useInfiniteScroll } from "../hooks/useInfiniteScroll";
import type { ComposedTableProps } from "../props";
import type { ColumnWindow } from "./useColumnWindow";

/** The rows of a body that has none, one list for every render. */
export const NO_ROWS: never[] = [];

/**
 * Result of the chrome-body path — plain or virtualized.
 *
 * @public
 */
export interface ChromeBodyData<TRow> {
  /** Prepared direct row entries shared by the desktop and mobile bodies. */
  preparedRows?: readonly VirtualTableRow<TRow>[];
  /** Row/card window virtualization state (disabled unless eligible). */
  virtualization: TableVirtualization<TRow>;
  /**
   * When grouping is armed, the (possibly virtual-windowed) flat entries
   * adapters should render. `undefined` when grouping is dormant.
   */
  groupingEntries?: readonly GroupedFlatEntry<TRow>[];
  /**
   * When a tree is armed, the (possibly virtual-windowed) entries adapters
   * should render. `undefined` when the table is flat.
   */
  treeEntries?: readonly TreeEntry<TRow>[];
  /** Sentinel ref that auto-loads the next page in infinite mode. */
  loadMoreRef: RefObject<HTMLDivElement | null>;
  /** Whether the load-more affordance applies (infinite mode, no error). */
  canLoadMore: boolean;
  /**
   * Attach to the `maxHeight` scroll box (when one renders) so the virtual
   * window and the loading of further pages track the box's scrolling instead
   * of the page's.
   */
  virtualScrollRef: RefCallback<HTMLElement>;
  /** Top-pinned rows, removed from the virtual window. */
  pinnedTopRows: readonly TRow[];
  /** Bottom-pinned rows, removed from the virtual window. */
  pinnedBottomRows: readonly TRow[];
  /** Host-owned summary rows stuck above the scroll window. */
  pinnedSummaryTop: readonly TRow[];
  /** Host-owned summary rows stuck below the scroll window. */
  pinnedSummaryBottom: readonly TRow[];
  /**
   * Horizontal column window. The lean path never windows sideways; the
   * virtualize feature fills this when `virtualizeColumns` is on.
   */
  columnWindow?: ColumnWindow<TRow>;
}

/** Whether a row's children are already in the data. */
export function hasLoadedChildren<TRow>(
  row: TRow,
  rows: readonly TRow[],
  props: ComposedTableProps<TRow>
): boolean {
  return coreHasLoadedChildren(row, rows, props);
}

/**
 * The chrome a body draws from: the table's chrome with the grouping and the
 * tree the chrome stages published. Both keys are always present, so a body
 * helper never reads a chrome that lacks them as "not grouped".
 *
 * @public
 */
export type BodyChrome<TRow> = TableChrome<TRow> & {
  readonly grouping: GroupingState<TRow> | undefined;
  readonly tree: TreeState<TRow> | undefined;
};

/**
 * The {@link BodyChrome} for this render.
 *
 * @public
 */
export function useBodyChrome<TRow>(
  chrome: TableChrome<TRow>
): BodyChrome<TRow> {
  const grouping = useFeatureState(GROUPING_STATE) as
    GroupingState<TRow> | undefined;
  const tree = useFeatureState(TREE_STATE) as TreeState<TRow> | undefined;
  return useMemo(
    () => ({ ...chrome, grouping, tree }),
    [chrome, grouping, tree]
  );
}

/** How many items the infinite-scroll sentinel counts as already rendered. */
export function bodySentinelCount<TRow>(chrome: BodyChrome<TRow>): number {
  return coreBodySentinelCount(chrome);
}

/** Partition pinned rows and the remaining scroll list. */
export function usePinnedScrollRows<TRow>(
  chrome: TableChrome<TRow>,
  rowKey: (row: TRow) => string
): {
  top: readonly TRow[];
  scroll: readonly TRow[];
  bottom: readonly TRow[];
} {
  const pinState = useFeatureState(ROW_PINNING_STATE)?.state;
  const sourceRows = chrome.source.rows;
  return useMemo(
    () => pinnedScrollRows(sourceRows, pinState, rowKey),
    [pinState, rowKey, sourceRows]
  );
}

/** Fetch the next infinite page if the source still has one. */
export function useFetchNextPage<TRow>(chrome: TableChrome<TRow>): () => void {
  const { source } = chrome;
  return useCallback(() => fetchNextBodyPage(source), [source]);
}

/**
 * Infinite-scroll sentinel used by both the plain and virtual body paths.
 *
 * Rows drawn whole inside a scroll box load as that box nears its end: the
 * sentinel below the box stays in view however many rows the box holds.
 */
export function useBodyLoadMore<TRow>(
  chrome: BodyChrome<TRow>,
  fetchNext: () => void,
  canLoadMore: boolean,
  box: HTMLElement | null
): RefObject<HTMLDivElement | null> {
  const { source } = chrome;
  const hasNextPage = Boolean(source.hasNextPage);
  const itemCount = bodySentinelCount(chrome);
  const onNearEnd = useEventCallback(fetchNext);
  // The item count watches the box anew after each page, so one too short to
  // fill it is followed by the next.
  useEffect(() => {
    if (box === null || !canLoadMore || !hasNextPage) return undefined;
    return watchBoxEnd(box, onNearEnd);
  }, [box, canLoadMore, hasNextPage, itemCount, onNearEnd]);
  return useInfiniteScroll<HTMLDivElement>({
    hasNextPage,
    isFetchingNextPage: Boolean(source.isFetchingNextPage),
    fetchNextPage: fetchNext,
    itemCount,
    enabled: canLoadMore && box === null,
  });
}

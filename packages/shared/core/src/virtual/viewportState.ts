/**
 * Whether a body can window, and the sentinel and pin split the plain path
 * reads. The window slice itself lives in `windowMath.ts`, so a table that
 * never windows does not load it. Browser measurement lives in
 * `rowMeasurement.ts` and is not imported here.
 */

import type { GroupedFlatEntry } from "../grouping/groupRows";
import type { RowPinState } from "../rows/rowPinModel";
import { partitionPinnedRows } from "../rows/rowPresentation";
import type { TableSource } from "../source/TableSource";

/* ── Body eligibility and the sentinel ─────────────────────────────── */

/** The chrome fields the body plan reads. */
export interface BodyChrome<TRow> {
  readonly source: Pick<
    TableSource<TRow>,
    | "rows"
    | "error"
    | "paginationMode"
    | "hasNextPage"
    | "isFetchingNextPage"
    | "fetchNextPage"
  >;
  readonly isPaged: boolean;
  readonly isMobile: boolean;
  readonly body: string;
  /** The grouped entries, or `undefined`: always passed, so "not grouped" is never a default. */
  readonly grouping:
    { readonly entries: readonly GroupedFlatEntry<TRow>[] } | undefined;
  /** The tree entries, or `undefined`: always passed, like `grouping`. */
  readonly tree:
    | {
        readonly entries: readonly {
          readonly row: TRow;
          readonly key: string;
        }[];
      }
    | undefined;
}

/**
 * How many items the infinite sentinel counts as rendered: grouped entries
 * when grouping renders, the open rows of a tree, the source rows otherwise.
 * A page that draws nothing new, such as the children of a closed row, does
 * not ask for the page after it.
 *
 * @public
 */
export function bodySentinelCount<TRow>(
  chrome: Pick<BodyChrome<TRow>, "grouping" | "source" | "tree">
): number {
  const entries = chrome.grouping?.entries ?? chrome.tree?.entries;
  return entries?.length ?? chrome.source.rows.length;
}

/**
 * Whether the load-more sentinel applies: an infinite list with no error,
 * and — when a window is armed inside a bounded box — not at all, because
 * the window itself reports reaching the end.
 *
 * @public
 */
export function bodyCanLoadMore(
  chrome: {
    readonly isPaged: boolean;
    readonly source: { readonly error?: unknown };
  },
  boxVirtual = false
): boolean {
  return !chrome.isPaged && !chrome.source.error && !boxVirtual;
}

/**
 * Fetch the next infinite page when the source has one and is not already
 * fetching it. After a failed page the reader asks again, with Retry: a list
 * that stands at its end would otherwise ask a failing server without pause.
 *
 * @public
 */
export function fetchNextBodyPage(
  source: Pick<
    TableSource<unknown>,
    "hasNextPage" | "isFetchingNextPage" | "fetchNextPage"
  > &
    Partial<Pick<TableSource<unknown>, "error">>
): void {
  if (source.hasNextPage && !source.isFetchingNextPage && !source.error) {
    source.fetchNextPage();
  }
}

/** How near its end a scroll box asks for the next page, in pixels. */
const BOX_END_DISTANCE = 200;

/**
 * Ask for the next page each time a scroll box is near its end: as it is
 * scrolled, and as it gets its size, so a page too short to fill the box is
 * followed by the next. A box that is not on screen has no height and asks
 * for nothing.
 *
 * A marker below the box cannot do this: the box never grows, so the marker
 * would stay in view and load every page.
 *
 * @param box - The element the rows scroll in.
 * @param onNearEnd - Called while the end is near; the caller decides whether
 *   there is a page to fetch.
 * @returns Stops watching.
 *
 * @public
 */
export function watchBoxEnd(
  box: HTMLElement,
  onNearEnd: () => void
): () => void {
  const check = (): void => {
    const left = box.scrollHeight - box.scrollTop - box.clientHeight;
    if (box.clientHeight > 0 && left <= BOX_END_DISTANCE) onNearEnd();
  };
  box.addEventListener("scroll", check, { passive: true });
  const observer =
    typeof ResizeObserver === "undefined"
      ? undefined
      : new ResizeObserver(check);
  observer?.observe(box);
  return () => {
    box.removeEventListener("scroll", check);
    observer?.disconnect();
  };
}

/**
 * Pinned rows and the list the window scrolls: every row when nothing is
 * pinned.
 *
 * @public
 */
export function pinnedScrollRows<TRow>(
  rows: readonly TRow[],
  pinState: RowPinState | undefined,
  rowKey: (row: TRow) => string
): { top: readonly TRow[]; scroll: readonly TRow[]; bottom: readonly TRow[] } {
  if (!pinState) return { top: [], scroll: rows, bottom: [] };
  return partitionPinnedRows(rows, pinState, rowKey);
}

/**
 * Whether a tree row's children are already in the data.
 *
 * @public
 */
export function hasLoadedChildren<TRow>(
  row: TRow,
  rows: readonly TRow[],
  options: {
    readonly getChildren?: (row: TRow) => readonly TRow[] | undefined;
    readonly getParentId?: (row: TRow) => string | null | undefined;
    readonly rowKey: (row: TRow) => string;
  }
): boolean {
  const nested = options.getChildren?.(row);
  if (nested !== undefined) return nested.length > 0;
  const { getParentId, rowKey } = options;
  if (!getParentId) return false;
  const id = rowKey(row);
  return rows.some((candidate) => getParentId(candidate) === id);
}

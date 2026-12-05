/**
 * Whether a body can window, and the sentinel and pin split the plain path
 * reads. The window slice itself lives in `windowMath.ts`, so a table that
 * never windows does not load it. Browser measurement lives in
 * `rowMeasurement.ts` and is not imported here.
 */

import { DEFAULT_CARD_SIZE_PX, DEFAULT_ROW_SIZE_PX } from "../constants";
import type { GroupedFlatEntry } from "../grouping/groupRows";
import type { RowPinState } from "../rows/rowPinModel";
import {
  estimateFromRowHeight,
  partitionPinnedRows,
} from "../rows/rowPresentation";
import type { RowHeight } from "../rows/rowStyle";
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
 * Whether the body is a real row or card list a window can apply to.
 *
 * A paged body normally needs none: the page size already bounds it.
 * Grouping and trees break that bound — a page of thirty rows walks out as
 * a hundred and forty entries — so an expanded page is eligible too.
 *
 * @public
 */
export function isBodyEligible<TRow>(
  chrome: Pick<
    BodyChrome<TRow>,
    "grouping" | "tree" | "isPaged" | "source" | "body"
  >
): boolean {
  const expanded = chrome.grouping !== undefined || chrome.tree !== undefined;
  return (
    (!chrome.isPaged || expanded) &&
    !chrome.source.error &&
    (chrome.body === "desktop" || chrome.body === "mobile")
  );
}

/**
 * Whether `virtualize` was asked for on a body it cannot window: a paged,
 * flat table.
 *
 * @public
 */
export function virtualizeIgnoredOnPage<TRow>(
  virtualize: boolean,
  chrome: Pick<BodyChrome<TRow>, "grouping" | "tree" | "source">
): boolean {
  const expanded = chrome.grouping !== undefined || chrome.tree !== undefined;
  return virtualize && chrome.source.paginationMode === "paged" && !expanded;
}

/**
 * A card's height on a phone, a row's on a desktop — or the host's
 * `rowHeight` — for the item at a window index.
 *
 * @public
 */
export function estimateBodyItemSize<TRow>(
  chrome: Pick<BodyChrome<TRow>, "isMobile" | "grouping" | "tree">,
  options: {
    readonly estimateCardSize?: number;
    readonly estimateRowSize?: number;
    readonly rowHeight?: RowHeight<TRow>;
  },
  scrollRows: readonly TRow[]
): (index: number) => number {
  const fallback = chrome.isMobile
    ? (options.estimateCardSize ?? DEFAULT_CARD_SIZE_PX)
    : (options.estimateRowSize ?? DEFAULT_ROW_SIZE_PX);
  return estimateFromRowHeight(options.rowHeight, fallback, (index) => {
    if (chrome.grouping) {
      const entry = chrome.grouping.entries[index];
      if (entry?.kind === "row") return { row: entry.row, index: entry.index };
      return undefined;
    }
    if (chrome.tree) {
      const entry = chrome.tree.entries[index];
      return entry ? { row: entry.row, index } : undefined;
    }
    const row = scrollRows[index];
    return row === undefined ? undefined : { row, index };
  });
}

/**
 * How many items the infinite sentinel counts as rendered: grouped entries
 * when grouping renders, the source rows otherwise.
 *
 * @public
 */
export function bodySentinelCount<TRow>(
  chrome: Pick<BodyChrome<TRow>, "grouping" | "source">
): number {
  if (chrome.grouping) return chrome.grouping.entries.length;
  return chrome.source.rows.length;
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
 * fetching it.
 *
 * @public
 */
export function fetchNextBodyPage(
  source: Pick<
    TableSource<unknown>,
    "hasNextPage" | "isFetchingNextPage" | "fetchNextPage"
  >
): void {
  if (source.hasNextPage && !source.isFetchingNextPage) source.fetchNextPage();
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
    readonly getParentId?: (row: TRow) => string | undefined;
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

/* ── Which window is armed ─────────────────────────────────────────── */

/**
 * Which of the body's three windows is armed — grouped entries, tree
 * entries or flat rows, at most one — or none.
 *
 * @public
 */
export type BodyWindowKind = "grouped" | "tree" | "flat" | "none";

/**
 * Which window a body arms. Grouping outranks a tree; a flat window covers
 * everything else.
 *
 * @public
 */
export function bodyWindowKind<TRow>(
  virtualize: boolean,
  chrome: Pick<
    BodyChrome<TRow>,
    "grouping" | "tree" | "isPaged" | "source" | "body"
  >
): BodyWindowKind {
  if (!virtualize || !isBodyEligible(chrome)) return "none";
  if (chrome.grouping) return "grouped";
  if (chrome.tree) return "tree";
  return "flat";
}

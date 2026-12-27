/**
 * Shared state shapes a framework binding returns from its hooks. Each
 * binding adapts core's stores to its reactivity and hands back these
 * shapes, so a kit reads the same fields in every framework.
 */
import type { QueryFilterGroup } from "../contracts/query";
import { stableKey } from "../utils/stableKey";
import type { HeaderSelectionState } from "./selectionState";

/**
 * The selection a host publishes for the runtime view.
 *
 * `selectedIds` is the host's set. This contribution does not copy it.
 *
 * @public
 */
export interface SelectionContribution {
  /** The set of selected row ids. */
  readonly selectedIds: ReadonlySet<string>;
  /** Whether the selection covers every row matching the current query. */
  readonly allMatching?: boolean;
  /** Observed source reachability; this flag grants no row or operation access. */
  readonly acrossPages?: boolean;
  /** Replace the selection with the given ids, or clear it when omitted. */
  readonly replace: (ids: readonly string[] | undefined) => void;
  /**
   * The id a row is selected by, where it is not the row's key. Absent, the
   * ids are row keys.
   */
  getId?(this: void, row: unknown): string;
}

/**
 * The host selection the runtime projects, or nothing when selection is omitted.
 *
 * Optional scope flags that the host left unset stay off the object. The
 * returned set and `replace` are the host's own.
 */
export function selectionContributionOf(
  selection: SelectionContribution | null | undefined
): SelectionContribution | undefined {
  if (!selection) return undefined;
  return {
    selectedIds: selection.selectedIds,
    ...(selection.allMatching === undefined
      ? {}
      : { allMatching: selection.allMatching }),
    ...(selection.acrossPages === undefined
      ? {}
      : { acrossPages: selection.acrossPages }),
    replace: selection.replace,
    ...(selection.getId && { getId: selection.getId }),
  };
}

/**
 * Selection state + actions returned by `useSelection`.
 *
 * @public
 */
export interface SelectionState {
  /** The set of selected ids. */
  selectedIds: ReadonlySet<string>;
  /** Number of selected ids. */
  selectedCount: number;
  /** Tri-state for the visible rows (`all` / `some` / `none`). */
  headerState: HeaderSelectionState;
  /** Whether a specific id is selected. */
  isSelected: (id: string) => boolean;
  /**
   * Whether a row is not selected and something under it is, in a tree that
   * selects whole branches.
   */
  isPartlySelected?: (id: string) => boolean;
  /** Toggle a single id. */
  toggle: (id: string) => void;
  /**
   * Toggle all leaf ids in a group (select missing, or deselect when all
   * selected) — one commit so memoized rows see a single selection change.
   */
  toggleGroupLeaves: (leafIds: readonly string[]) => void;
  /** Toggle every visible id (select all, or clear all if already full). */
  toggleAll: () => void;
  /** Clear the entire selection. */
  clear: () => void;
  /** Replace the selection with the given ids, or clear it when omitted. */
  replace: (ids: readonly string[] | undefined) => void;
  /** The visible ids, in row order. */
  visibleIds: string[];
  /** True when the user chose "select all matching" across every page. */
  allMatching: boolean;
  /** Extend the selection to every matching row (across all pages). */
  selectAllMatching: () => void;
  /** Whether the source can answer for rows beyond the ones on screen. */
  acrossPages: boolean;
}

/** Reads a filter tree as text; a table with filters brings its own. */
let readTree = (tree: QueryFilterGroup): string => {
  try {
    return stableKey(tree);
  } catch {
    // JSON cannot write a bigint or a cycle. Such an operand is told apart
    // only by the filters' own reader, and is no reason to draw no table.
    return "";
  }
};

/**
 * Read filter trees with `reader` from now on. The filter engine brings one
 * that also tells apart the operands JSON cannot write. The two agree on every
 * other tree, so a table that has drawn already keeps its key.
 */
export function readFilterTreesWith(
  reader: (tree: QueryFilterGroup) => string
): void {
  readTree = reader;
}

/**
 * The identity of a table's result set for selection: the search, the
 * filter values, the advanced filter tree and the grouping. A selection is
 * kept across page, sort and page-size changes and cleared when this
 * changes, because a different result set can hide a selected row. A table
 * that scrolls back to its top when its filters change reads them this way too.
 *
 * An equivalent filter tree gives the same key, so a host may build one on each
 * render. With the filters feature, an operand that is not plain data (a class
 * instance, a function, an object with a getter) counts by identity.
 *
 * @param source - The table's current query.
 * @returns A string that changes exactly when the result set does.
 *
 * @public
 */
export function selectionResetKey(source: {
  readonly search: string;
  readonly extra: unknown;
  readonly filterTree?: QueryFilterGroup;
  readonly groupBy?: unknown;
}): string {
  const tree = source.filterTree ? readTree(source.filterTree) : "";
  return `${stableKey([source.search, source.extra, source.groupBy])}|${tree}`;
}

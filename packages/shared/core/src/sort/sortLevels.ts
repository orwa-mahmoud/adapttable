import type { SortLevel } from "../contracts/query";

/** The sort of an unsorted table, one object for every reader. */
export const NO_SORT: readonly SortLevel[] = [];

/** Whether two sorts name the same levels in the same order. */
export function sameSortLevels(
  a: readonly SortLevel[] | undefined,
  b: readonly SortLevel[] | undefined
): boolean {
  if (a === b) return true;
  if (a?.length !== b?.length) return false;
  return (a ?? NO_SORT).every(
    (level, index) =>
      level.key === b?.[index]?.key && level.dir === b[index]?.dir
  );
}

/**
 * The sort when it is by exactly one column, for a control that shows one
 * choice, such as a "Sort by" select.
 *
 * @param levels - The table's sort.
 * @returns The level, or `undefined` when no column or several are sorted.
 *
 * @public
 */
export function singleSort(
  levels: readonly SortLevel[]
): SortLevel | undefined {
  return levels.length === 1 ? levels[0] : undefined;
}

/**
 * The sort after a click on a column's header: ascending, then descending,
 * then cleared. A click on any column of a sort by several sorts by that
 * column alone.
 *
 * @param levels - The table's sort.
 * @param key - The column whose header was clicked.
 * @returns The sort to set.
 *
 * @public
 */
export function nextSortLevels(
  levels: readonly SortLevel[],
  key: string
): readonly SortLevel[] {
  const current = singleSort(levels);
  if (current?.key !== key) return [{ key, dir: "asc" }];
  return current.dir === "asc" ? [{ key, dir: "desc" }] : [];
}

import type { TreeEntry } from "../tree/treeRows";

/**
 * A rendered row and its position in the body.
 *
 * @public
 */
export interface BodyRowEntry<TRow> {
  /** The row. */
  row: TRow;
  /** Its position for `data-index` and cell navigation. */
  index: number;
  /** Its position before pinned rows were removed from the window. */
  sourceIndex?: number;
  /** Stable row key. */
  key: string;
  /** Its place in a rendered tree. */
  treeEntry?: TreeEntry<TRow>;
}

function treeBodyEntries<TRow>(
  entries: readonly TreeEntry<TRow>[],
  firstEntry: number
): BodyRowEntry<TRow>[] {
  return entries.map((entry, offset) => ({
    row: entry.row,
    index: firstEntry + offset,
    key: entry.key,
    treeEntry: entry,
  }));
}

/**
 * The rows a body renders in order. Flat entries are copied into a new list.
 *
 * @param rows - The flat entries, for a body that is not a tree.
 * @param tree - The tree, whose entries may be the part a window draws.
 * @param firstEntry - The place of the tree's first entry given, among all of
 *   its open ones.
 *
 * @public
 */
export function bodyRowEntries<TRow>(
  rows: readonly {
    row: TRow;
    index: number;
    key: string;
    sourceIndex?: number;
  }[],
  tree?: { entries: readonly TreeEntry<TRow>[] },
  firstEntry = 0
): BodyRowEntry<TRow>[] {
  if (tree) return treeBodyEntries(tree.entries, firstEntry);
  return rows.map(({ row, index, sourceIndex, key }) => ({
    row,
    index,
    sourceIndex,
    key,
  }));
}

/** Read prepared entries directly, or resolve a tree's visible entries. */
export function preparedBodyEntries<TRow>(
  rows: readonly BodyRowEntry<TRow>[],
  tree?: { entries: readonly TreeEntry<TRow>[] },
  firstEntry = 0
): readonly BodyRowEntry<TRow>[] {
  return tree ? treeBodyEntries(tree.entries, firstEntry) : rows;
}

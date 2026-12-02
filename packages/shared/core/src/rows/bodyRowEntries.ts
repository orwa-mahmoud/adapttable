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
  entries: readonly TreeEntry<TRow>[]
): BodyRowEntry<TRow>[] {
  return entries.map((entry, index) => ({
    row: entry.row,
    index,
    key: entry.key,
    treeEntry: entry,
  }));
}

/**
 * The rows a body renders in order. Flat entries are copied into a new list.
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
  tree?: { entries: readonly TreeEntry<TRow>[] }
): BodyRowEntry<TRow>[] {
  if (tree) return treeBodyEntries(tree.entries);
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
  tree?: { entries: readonly TreeEntry<TRow>[] }
): readonly BodyRowEntry<TRow>[] {
  return tree ? treeBodyEntries(tree.entries) : rows;
}

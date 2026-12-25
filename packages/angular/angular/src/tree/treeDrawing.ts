/**
 * What a table draws for a tree: the treegrid's semantics and the props of
 * the cell that carries the chevron. The live tree carries it, so a table
 * without `tree()` never loads it.
 */
import type { TableLabels, TreeEntry } from "@adapttable/core";
import {
  type TreeCellProps,
  treeRowAria,
  treeTableAria,
} from "@adapttable/core/binding";

/**
 * One tree column cell, as the body asks for it.
 *
 * @public
 */
export interface TreeCellRequest<TRow> {
  /** The live tree: the column with the chevron, and what opens a node. */
  readonly tree: {
    readonly columnKey: string | undefined;
    readonly expansion: { readonly toggle: (id: string) => void };
  };
  readonly entry: TreeEntry<TRow> | undefined;
  readonly columnKey: string;
  readonly labels: TableLabels;
  /** The cell's own content. */
  readonly children: unknown;
}

/**
 * Draws a live tree.
 *
 * @public
 */
export interface TreeDrawing {
  /** The table element's role and row count. */
  readonly tableAria: typeof treeTableAria;
  /** A row's level, place and open state. */
  readonly rowAria: typeof treeRowAria;
  /** The tree cell's props, or `undefined` for a cell without a chevron. */
  readonly cellProps: <TRow>(
    request: TreeCellRequest<TRow>
  ) => TreeCellProps<unknown> | undefined;
}

/** The props each entry's cell was last drawn with. */
const DRAWN = new WeakMap<object, TreeCellProps<unknown>>();

function cellProps<TRow>({
  tree,
  entry,
  columnKey,
  labels,
  children,
}: TreeCellRequest<TRow>): TreeCellProps<unknown> | undefined {
  if (entry === undefined || columnKey !== tree.columnKey) return undefined;
  const onToggle = tree.expansion.toggle;
  const drawn = DRAWN.get(entry);
  if (
    drawn !== undefined &&
    drawn.children === children &&
    drawn.labels === labels &&
    drawn.onToggle === onToggle &&
    drawn.columnKey === columnKey
  )
    return drawn;
  // Slot props erase the row type: core types every slot's row as `never`.
  const props = {
    entry,
    columnKey,
    treeColumnKey: columnKey,
    labels,
    onToggle,
    children,
  };
  DRAWN.set(entry, props);
  return props;
}

/** The one drawing every live tree carries. */
export const TREE_DRAWING: TreeDrawing = {
  tableAria: treeTableAria,
  rowAria: treeRowAria,
  cellProps,
};

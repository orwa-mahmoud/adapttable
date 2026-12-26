/**
 * Hierarchical rows — a tree the DATA declares, not one derived from values.
 *
 * This is deliberately not the grouping model. A group is an answer to a
 * question the reader asked ("by team"), computed from values and re-computed
 * when they change the question. A tree is a fact about the rows: a folder
 * contains files, a task has subtasks, an account rolls up to a parent. Sharing
 * one implementation would mean either grouping that cannot express a real
 * hierarchy, or a tree that reshuffles when someone sorts a column.
 *
 * A host declares the shape either way round — `getChildren(row)` for nested
 * data, or `getParentId(row)` for a flat table with a parent column — and the
 * model flattens it to the same list of entries adapters render.
 */

import type { ColumnMetadata } from "../contracts/columns";

/**
 * One visual row of a tree: the row itself, plus where it sits.
 *
 * @public
 */
export interface TreeEntry<TRow> {
  /** The row. */
  row: TRow;
  /** Its stable id. */
  key: string;
  /** Depth from zero — what the tree column indents by. */
  level: number;
  /** Whether it has children at all, loaded or not. */
  hasChildren: boolean;
  /** Whether its children are showing. */
  expanded: boolean;
  /** Its ancestors' ids, outermost first — what collapsing a parent hides. */
  path: readonly string[];
  /** Immediate parent id, or `undefined` for a root row. */
  parentId?: string;
  /** Zero-based position among rows with the same parent. */
  siblingIndex?: number;
  /**
   * Every descendant's id, for selection: ticking a folder ticks what is in
   * it, and a parent shows as partly selected when only some are.
   */
  descendantIds: readonly string[];
  /** Whether children are being fetched for this node right now. */
  loading?: boolean;
}

/**
 * How a host declares the hierarchy.
 *
 * @public
 */
export interface TreeShape<TRow> {
  /** Nested data: the children of a row, if any. */
  getChildren?: (row: TRow) => readonly TRow[] | undefined;
  /** Flat data: the id of a row's parent, if any. */
  getParentId?: (row: TRow) => string | undefined;
  /**
   * Whether a row has children the browser has not fetched yet. Without it a
   * node with no loaded children is a leaf, which is the right default for
   * data that is all in hand.
   */
  hasChildren?: (row: TRow) => boolean;
}

/**
 * What {@link buildTreeEntries} needs.
 *
 * @public
 */
export interface BuildTreeEntriesOptions<TRow> extends Omit<
  TreeShape<TRow>,
  "getParentId"
> {
  /** Flat data: a row's parent id; `null` or `undefined` for a root. */
  getParentId?: (row: TRow) => string | null | undefined;
  /** The rows, nested or flat. */
  rows: readonly TRow[];
  /** Row identity. */
  getRowId: (row: TRow) => string;
  /** Which nodes are expanded, by id. */
  expandedIds: ReadonlySet<string>;
  /** Nodes whose children are being fetched. */
  loadingIds?: ReadonlySet<string>;
}

/**
 * Flatten a hierarchy into the rows a table renders, in reading order.
 *
 * A collapsed node contributes itself and nothing beneath it. `descendantIds`
 * covers the whole subtree whether or not it is showing, because selecting a
 * folder means selecting what is in it — including the part currently folded
 * away.
 *
 * @typeParam TRow - The row type.
 * @param options - See {@link BuildTreeEntriesOptions}.
 * @returns The entries, in render order.
 *
 * @public
 */
export function buildTreeEntries<TRow>(
  options: BuildTreeEntriesOptions<TRow>
): TreeEntry<TRow>[] {
  return walkTree(options, (id) => options.expandedIds.has(id));
}

/** Every loaded row in render order, the rows under a closed parent included. */
export function everyTreeEntry<TRow>(
  options: Omit<BuildTreeEntriesOptions<TRow>, "expandedIds">
): TreeEntry<TRow>[] {
  return walkTree(options, () => true);
}

function walkTree<TRow>(
  options: Omit<BuildTreeEntriesOptions<TRow>, "expandedIds">,
  isExpanded: (id: string) => boolean
): TreeEntry<TRow>[] {
  const { rows, getRowId, loadingIds, getChildren, getParentId, hasChildren } =
    options;
  // One id per row for this build: the walk, the roots and the subtree
  // lists below all ask for it, and the host's `getRowId` may not be cheap.
  const ids = new Map<TRow, string>();
  const idOf = (row: TRow): string => {
    let id = ids.get(row);
    if (id === undefined) {
      id = getRowId(row);
      ids.set(row, id);
    }
    return id;
  };
  const childrenOf =
    getChildren ?? childrenFromParentIds(rows, getParentId, idOf);
  const present = getParentId ? new Set(rows.map(idOf)) : undefined;
  const roots = getParentId
    ? rows.filter((row) => {
        const parent = getParentId(row);
        return parent == null || !present?.has(parent);
      })
    : rows;
  const entries: TreeEntry<TRow>[] = [];
  // Each row's subtree, listed once and reused by every ancestor's list.
  const subtrees = new Map<TRow, readonly string[]>();
  const descendantsOf = (row: TRow): readonly string[] => {
    const known = subtrees.get(row);
    if (known) return known;
    const list: string[] = [];
    for (const child of childrenOf(row) ?? []) {
      list.push(idOf(child));
      for (const id of descendantsOf(child)) list.push(id);
    }
    subtrees.set(row, list);
    return list;
  };
  const walk = (
    list: readonly TRow[],
    level: number,
    path: string[],
    parentId?: string
  ): void => {
    for (const [siblingIndex, row] of list.entries()) {
      const key = idOf(row);
      const children = childrenOf(row) ?? [];
      const expandable = children.length > 0 || hasChildren?.(row) === true;
      const expanded = expandable && isExpanded(key);
      entries.push({
        row,
        key,
        level,
        hasChildren: expandable,
        expanded,
        path,
        parentId,
        siblingIndex,
        descendantIds: descendantsOf(row),
        loading: loadingIds?.has(key),
      });
      if (expanded && children.length > 0) {
        walk(children, level + 1, [...path, key], key);
      }
    }
  };

  walk(roots, 0, []);
  return entries;
}

/**
 * Read children from a flat list keyed by parent id.
 *
 * Built once per call rather than scanned per row: a thousand rows scanned for
 * each of a thousand rows is a million comparisons for a table nobody would
 * call large.
 */
function childrenFromParentIds<TRow>(
  rows: readonly TRow[],
  getParentId: BuildTreeEntriesOptions<TRow>["getParentId"],
  getRowId: (row: TRow) => string
): (row: TRow) => readonly TRow[] {
  if (!getParentId) return () => [];
  const byParent = new Map<string, TRow[]>();
  for (const row of rows) {
    const parent = getParentId(row);
    if (parent == null) continue;
    const siblings = byParent.get(parent) ?? [];
    siblings.push(row);
    byParent.set(parent, siblings);
  }
  return (row) => byParent.get(getRowId(row)) ?? [];
}

/**
 * Keep the rows that match, and every ancestor that leads to one.
 *
 * A filtered tree that dropped the folders would leave matching files with no
 * path to them — the reader would see a flat list and lose the one thing the
 * tree was for. Ancestors are kept even when they do not match themselves.
 *
 * @typeParam TRow - The row type.
 * @param options - The shape, the rows, and the predicate.
 * @returns The rows that survive, nested exactly as they arrived.
 *
 * @public
 */
export function filterTreeRows<TRow>(options: {
  rows: readonly TRow[];
  getChildren: (row: TRow) => readonly TRow[] | undefined;
  /** Rebuild a row with the children that survived — the host owns its shape. */
  withChildren: (row: TRow, children: readonly TRow[]) => TRow;
  match: (row: TRow) => boolean;
}): TRow[] {
  const { rows, getChildren, withChildren, match } = options;
  return rows.flatMap((row) => {
    const kept = filterTreeRows({
      rows: getChildren(row) ?? [],
      getChildren,
      withChildren,
      match,
    });
    if (kept.length === 0 && !match(row)) return [];
    return [withChildren(row, kept)];
  });
}

/**
 * The style a tree column's cell carries at a given depth.
 *
 * Logical padding, so a tree indents from the right in Arabic and Hebrew
 * without a second rule — the same one grouping uses, at the same step, so a
 * table that has both does not step differently between them.
 *
 * @param level - Depth from zero.
 * @returns The style for the tree column's cell.
 *
 * @public
 */
export function treeIndentStyle(level: number): {
  paddingInlineStart?: string;
} {
  return level > 0 ? { paddingInlineStart: `${level * 1.5}rem` } : {};
}

/**
 * The style a card carries at a given depth.
 *
 * A card is a block, not a cell, so the whole card steps in rather than its
 * text — on a narrow screen an indented card edge reads as hierarchy where an
 * indented line reads as a typo. Logical margin, so it steps from the right
 * in Arabic and Hebrew.
 *
 * @param level - Depth from zero.
 * @returns The style for the card.
 *
 * @public
 */
export function treeCardStyle(level: number): {
  marginInlineStart?: string;
} {
  return level > 0 ? { marginInlineStart: `${level * 1.25}rem` } : {};
}

/**
 * The ARIA a table carries while its rows are a tree: a row's level, open
 * state and place among its siblings are only read inside a treegrid, which
 * counts every entry, shown or not. The header row is left out, as it is from
 * each row's `aria-rowindex` and from every other table's count.
 *
 * @param entryCount - How many tree entries the table holds; none when its
 *   rows are not a tree.
 * @returns The attributes, empty outside a tree.
 *
 * @public
 */
export function treeTableAria(entryCount: number | undefined): {
  readonly role?: "treegrid";
  readonly "aria-rowcount"?: number;
} {
  return entryCount === undefined
    ? {}
    : { role: "treegrid", "aria-rowcount": entryCount };
}

/**
 * The ARIA a tree row carries: its depth from one, whether it is open when it
 * has children, and its place among its siblings.
 *
 * @param entry - The row's tree entry; none for a row outside a tree.
 * @returns The attributes, empty outside a tree.
 *
 * @public
 */
export function treeRowAria<TRow>(entry: TreeEntry<TRow> | undefined): {
  readonly "aria-level"?: number;
  readonly "aria-expanded"?: boolean;
  readonly "aria-posinset"?: number;
} {
  if (!entry) return {};
  return {
    "aria-level": entry.level + 1,
    "aria-expanded": entry.hasChildren ? entry.expanded : undefined,
    "aria-posinset":
      entry.siblingIndex === undefined ? undefined : entry.siblingIndex + 1,
  };
}

/**
 * Which column renders the chevron and the indent.
 *
 * @public
 */
export function treeColumnKey<TRow>(
  columns: readonly ColumnMetadata<TRow>[],
  declared?: string
): string | undefined {
  if (declared !== undefined) return declared;
  return columns[0]?.key;
}

export { bodyRowEntries, type BodyRowEntry } from "../rows/bodyRowEntries";

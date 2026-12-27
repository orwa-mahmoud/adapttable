/**
 * Tree rows — `@adapttable/<kit>/tree`.
 *
 * Expansion, lazy children and the walked hierarchy live on this entry.
 * The hooks mount in-tree through `TREE_LIVE`.
 */

import { buildTreeEntries, treeColumnKey } from "@adapttable/core";
import {
  closeFailedTreeNode,
  coreTree,
  toggleTreeNode,
  treeExportExpandedIds,
} from "@adapttable/core/binding";
import { type ReactNode, useMemo } from "react";

import { drawnColumns } from "../chrome/drawnColumns";
import { useLazyChildren } from "../tree/useLazyChildren";
import { useTreeExpansion } from "../tree/useTreeExpansion";
import { hasLoadedChildren } from "../virtual/chromeBodyShared";
import { FeatureStateScope } from "./featureState";
import { slotRender } from "./providers";
import {
  type ChromeExtraDraw,
  type ChromeExtraSlotProps,
  TREE_LIVE,
} from "./slotKeys";
import { TREE_STATE, type TreeState } from "./stateKeys";
import type { NoCall, RowTypedFeature, TableFeature } from "./tableFeature";

function LiveTree<TRow>({
  chrome,
  props,
  children,
}: Readonly<ChromeExtraSlotProps<TRow>>): ReactNode {
  const getRowId = chrome.getRowId;
  const treeExpansion = useTreeExpansion({
    expandedIds: props.expandedIds,
    defaultExpandedIds: props.defaultExpandedIds,
    onExpandedIdsChange: props.onExpandedIdsChange,
  });
  const treeShaped =
    props.getChildren !== undefined || props.getParentId !== undefined;
  const lazyChildren = useLazyChildren({
    onLoadChildren: props.onLoadChildren,
    hasLoadedChildren: (row) =>
      hasLoadedChildren(row, chrome.source.rows, props),
    getRowId,
    // A node whose children failed to arrive closes, so the next click is a
    // retry rather than a close followed by an open.
    onLoadFailed: (_row, id) => {
      closeFailedTreeNode(treeExpansion, id);
    },
  });
  const treeEntries = useMemo(
    () =>
      treeShaped
        ? buildTreeEntries({
            rows: chrome.source.rows,
            getRowId,
            expandedIds: treeExpansion.expandedIds,
            loadingIds: lazyChildren.loadingIds,
            getChildren: props.getChildren,
            getParentId: props.getParentId,
            hasChildren: props.hasChildren,
          })
        : undefined,
    [
      treeShaped,
      chrome.source.rows,
      getRowId,
      treeExpansion.expandedIds,
      lazyChildren.loadingIds,
      props.getChildren,
      props.getParentId,
      props.hasChildren,
    ]
  );
  const treeExportEntries = useMemo(
    () =>
      treeEntries
        ? buildTreeEntries({
            rows: chrome.source.rows,
            getRowId,
            expandedIds: treeExportExpandedIds(treeEntries),
            getChildren: props.getChildren,
            getParentId: props.getParentId,
            hasChildren: props.hasChildren,
          })
        : undefined,
    [
      treeEntries,
      chrome.source.rows,
      getRowId,
      props.getChildren,
      props.getParentId,
      props.hasChildren,
    ]
  );
  const columns = drawnColumns(chrome);
  const tree = useMemo(() => {
    if (!treeEntries) return undefined;
    const getChildren = props.getChildren;
    const getParentId = props.getParentId;
    return {
      entries: treeEntries,
      allEntries: treeExportEntries,
      ...(getChildren ? { getChildren } : {}),
      ...(getParentId
        ? { getParentId: (row: TRow) => getParentId(row) ?? undefined }
        : {}),
      expansion: {
        ...treeExpansion,
        toggle: (id: string) => {
          toggleTreeNode(treeEntries, id, {
            loadIfNeeded: lazyChildren.loadIfNeeded,
            toggle: treeExpansion.toggle,
          });
        },
      },
      loadingIds: lazyChildren.loadingIds,
      failedIds: lazyChildren.failedIds,
      columnKey: treeColumnKey(columns, props.treeColumn),
      selectDescendants: props.selectDescendants,
    };
  }, [
    treeEntries,
    treeExportEntries,
    treeExpansion,
    lazyChildren,
    props.getChildren,
    props.getParentId,
    props.treeColumn,
    props.selectDescendants,
    columns,
  ]);

  return (
    <FeatureStateScope
      stateKey={TREE_STATE}
      value={tree as TreeState | undefined}
    >
      {children(chrome)}
    </FeatureStateScope>
  );
}

/**
 * How the rows form a tree, and who holds the open branches.
 *
 * @public
 */
export interface TreeFeatureOptions<TRow> {
  /** A row's children, for rows that hold them. */
  getChildren?: (row: TRow) => readonly TRow[] | undefined;
  /** The id of a row's parent, for a flat list; none for a top-level row. */
  getParentId?: (row: TRow) => string | null | undefined;
  /** Whether a row has children to load, before they are there. */
  hasChildren?: (row: TRow) => boolean;
  /** The key of the column that carries the indent and the chevron. */
  treeColumn?: string;
  /**
   * Ticking a row ticks everything under it, open or folded, and a parent
   * shows as partly selected while only some of it is. Off, a tick is about
   * the one row.
   */
  selectDescendants?: boolean;
  /** Load a branch's children when it opens for the first time. */
  onLoadChildren?: (row: TRow) => void | Promise<void>;
  /** The open branches, for a host that holds them. */
  expandedIds?: readonly string[];
  /** The branches open at the start, when the table holds them. */
  defaultExpandedIds?: readonly string[];
  /** Told of the open branches after each change. */
  onExpandedIdsChange?: (ids: string[]) => void;
}

const DRAWS = [
  /* @__PURE__ */ slotRender<ChromeExtraDraw>(TREE_LIVE, (props) => (
    <LiveTree {...props} />
  )),
];

/** The row is the table's own when the feature is written inside it. @public */
export function tree<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Render rows as an expandable tree.
 *
 * @public
 */
export function tree<TRow>(
  options?: TreeFeatureOptions<TRow>
): TableFeature<TRow>;
export function tree<TRow>(
  options?: TreeFeatureOptions<TRow>
): TableFeature<TRow> {
  return {
    ...coreTree<TRow>({ ...options }),
    renders: DRAWS,
  };
}

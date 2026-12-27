import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  injectLazyChildren,
  injectTreeExpansion,
  type MaybeSignal,
  type TreeImplementation,
  treeModel,
} from "@adapttable/angular";
import { buildTreeEntries } from "@adapttable/core";
import {
  closeFailedTreeNode,
  coreTree,
  toggleTreeNode,
  treeExportExpandedIds,
} from "@adapttable/core/binding";

import { withFeatureCode } from "../featureCode";

/** The tree's code, filed by {@link tree}. */
const TREE_IMPLEMENTATION: TreeImplementation = {
  expansion: injectTreeExpansion,
  lazyChildren: injectLazyChildren,
  entries: buildTreeEntries,
  exportExpandedIds: treeExportExpandedIds,
  toggle: toggleTreeNode,
  closeFailed: closeFailedTreeNode,
};

/**
 * Options for {@link tree}.
 *
 * @public
 */
export interface TreeFeatureOptions<TRow> {
  /** A row's nested children, when the rows arrive nested. */
  readonly getChildren?: (row: TRow) => readonly TRow[] | undefined;
  /** A row's parent id, when the rows arrive flat; `null` for a root. */
  readonly getParentId?: (row: TRow) => string | null | undefined;
  /** Whether a row has children, loaded or not — for lazy trees. */
  readonly hasChildren?: (row: TRow) => boolean;
  /** The column that carries the chevron. Defaults to the first one shown. */
  readonly treeColumn?: string;
  /**
   * Fetch a node's children when it opens. Resolve once they are in the rows
   * the table reads.
   */
  readonly onLoadChildren?: (row: TRow) => void | Promise<void>;
  /**
   * The host's open node ids. Pass a signal to follow changes; clear with `[]`.
   */
  readonly expandedIds?: MaybeSignal<readonly string[]>;
  /** The nodes that start open, while the table holds the state. */
  readonly defaultExpandedIds?: readonly string[];
  /** Told the next open ids whenever a node opens or closes. */
  readonly onExpandedIdsChange?: (ids: string[]) => void;
  /**
   * Ticking a row ticks everything under it, open or folded, and a parent
   * shows as partly selected while only some of it is. Off, a tick is about
   * the one row.
   */
  readonly selectDescendants?: boolean;
}

/**
 * Render rows as an expandable tree.
 *
 * @param options - See {@link TreeFeatureOptions}.
 * @returns The feature.
 *
 * @public
 */
export function tree<TRow>(
  options: TreeFeatureOptions<TRow> = {}
): AdaptTableFeature {
  return withFeatureCode(
    withFeatureCode<AdaptTableFeature, TreeImplementation>(
      coreTree<unknown>({ ...options }),
      FEATURE_IMPLEMENTATIONS.tree,
      TREE_IMPLEMENTATION
    ),
    FEATURE_IMPLEMENTATIONS.treeModel,
    treeModel
  );
}

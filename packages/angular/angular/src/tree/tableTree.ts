import { featureOptionsOf } from "@adapttable/angular";
import type { Signal } from "@angular/core";

import { type TableTree, type TreeOptions, treeOver } from "./treeModel";

export type { TableTree, TreeOptions } from "./treeModel";

/**
 * The live tree while `tree()` is composed, `undefined` when it is not. The
 * signal holds `undefined` while the rows are not tree-shaped — neither
 * `getChildren` nor `getParentId` given.
 *
 * @param options - See {@link TreeOptions}.
 * @returns The model as a signal, or `undefined` when the tree is not composed.
 *
 * @public
 */
export function injectTree<TRow>(
  options: TreeOptions<TRow>
): Signal<TableTree<TRow> | undefined> | undefined {
  return treeOver(options, featureOptionsOf(options.features), injectTree);
}

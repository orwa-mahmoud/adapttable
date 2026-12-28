import { buildTreeEntries, treeColumnKey } from "@adapttable/core";
import {
  closeFailedTreeNode,
  coreTree,
  hasLoadedChildren,
  toggleTreeNode,
  treeExportExpandedIds,
} from "@adapttable/core/binding";
import type {
  FeatureMountContext,
  NoCall,
  RowTypedFeature,
  TableFeature,
} from "@adapttable/vue";
import { computed, onScopeDispose, watchEffect } from "vue";

import { type TableTree, treeModelKey } from "../hierarchy/models";
import { projectHeadlessRows } from "../rows/headlessRowsModel";
import { scheduleTick } from "../scheduleTick";
import type { RowSelection } from "../selection/selection";
import { branchRowSelection } from "../tree/branchRowSelection";
import { useLazyChildren } from "../tree/lazyChildren";
import {
  type TreeExpansionOptions,
  useTreeExpansion,
} from "../tree/treeExpansion";
export interface TreeFeatureOptions<TRow> extends Omit<
  TreeExpansionOptions,
  "enabled"
> {
  readonly getChildren?: (row: TRow) => readonly TRow[] | undefined;
  readonly getParentId?: (row: TRow) => string | null | undefined;
  readonly hasChildren?: (row: TRow) => boolean;
  readonly treeColumn?: string;
  /**
   * Ticking a row ticks everything under it, open or folded, and a parent
   * shows as partly selected while only some of it is. Off, a tick is about
   * the one row.
   */
  readonly selectDescendants?: boolean;
  readonly onLoadChildren?: (row: TRow) => void | Promise<void>;
}
function useTree<TRow>(context: FeatureMountContext<TRow>): void {
  let disposed = false;
  onScopeDispose(() => {
    disposed = true;
  });
  const options = computed(
    () => context.options.value as TreeFeatureOptions<TRow>
  );
  const expansion = useTreeExpansion(() => ({
    ...options.value,
    enabled: context.active,
  }));
  const lazy = useLazyChildren(() => ({
    enabled: context.active,
    onLoadChildren: options.value.onLoadChildren,
    hasLoadedChildren: (row) =>
      hasLoadedChildren(row, context.source.value.rows, {
        ...options.value,
        rowKey: context.table.rowKey,
      }),
    getRowId: context.table.rowKey,
    onLoadFailed: (_row, id) => {
      scheduleTick(() => {
        if (!disposed && context.active.value)
          closeFailedTreeNode(expansion.value, id);
      });
    },
  }));
  const entries = computed(() =>
    buildTreeEntries({
      ...options.value,
      rows: context.source.value.rows,
      getRowId: context.table.rowKey,
      expandedIds: expansion.value.expandedIds,
      loadingIds: lazy.value.loadingIds,
    })
  );
  const allEntries = computed(() =>
    buildTreeEntries({
      ...options.value,
      rows: context.source.value.rows,
      getRowId: context.table.rowKey,
      expandedIds: treeExportExpandedIds(entries.value),
    })
  );
  // One for each selection: the rows hold what they draw from it.
  let branches: { own: RowSelection; made: RowSelection } | undefined;
  const selectBranches = (own: RowSelection): RowSelection => {
    if (branches?.own !== own)
      branches = { own, made: branchRowSelection(own, () => entries.value) };
    return branches.made;
  };
  const model = computed((): TableTree<TRow> | undefined => {
    if (!options.value.getChildren && !options.value.getParentId)
      return undefined;
    return {
      entries: entries.value,
      allEntries: allEntries.value,
      expansion: {
        ...expansion.value,
        toggle: (id) => {
          if (!disposed && context.active.value)
            toggleTreeNode(entries.value, id, {
              loadIfNeeded: lazy.value.loadIfNeeded,
              toggle: expansion.value.toggle,
            });
        },
      },
      loadingIds: lazy.value.loadingIds,
      failedIds: lazy.value.failedIds,
      columnKey: treeColumnKey(
        context.table.columns.value,
        options.value.treeColumn
      ),
      selectBranches:
        options.value.selectDescendants === true ? selectBranches : undefined,
    };
  });
  watchEffect(() => context.state.set(treeModelKey<TRow>(), model.value), {
    flush: "sync",
  });
}
/** The row is the table's own when the feature is written inside it. @public */
export function tree<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/** Walk nested or parent-id rows; lazy fetching remains host owned. @public */
export function tree<TRow>(
  options?: TreeFeatureOptions<TRow>
): TableFeature<TRow>;
export function tree<TRow>(
  options: TreeFeatureOptions<TRow> = {}
): TableFeature<TRow> {
  const base = coreTree<TRow>({ ...options });
  return {
    id: base.id,
    labels: base.labels,
    apply: (input) => ({
      ...base.apply?.(input),
      bodyModel: projectHeadlessRows,
    }),
    mount: useTree,
  };
}
export type { TableTree } from "../hierarchy/models";
export type { UseLazyChildrenOptions } from "../tree/lazyChildren";
export { useLazyChildren } from "../tree/lazyChildren";
export type { TreeExpansionOptions } from "../tree/treeExpansion";
export { useTreeExpansion } from "../tree/treeExpansion";

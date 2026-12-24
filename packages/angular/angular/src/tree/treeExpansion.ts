/**
 * Which tree nodes are open, as a signal — core's expansion actions over a
 * controllable id set.
 *
 * Separate state from row expansion (a detail panel) and from group collapse
 * (a derived bucket): a table can have all three at once. Expanded rather
 * than collapsed, unlike groups: a tree starts folded, so the open set is the
 * small one.
 */

import {
  rekeyRowIdSet,
  treeExpansionActions,
  type TreeExpansionState,
} from "@adapttable/core/binding";
import {
  assertInInjectionContext,
  computed,
  inject,
  Injector,
  type Signal,
} from "@angular/core";

import type { MaybeSignalOptional } from "../store";
import { followRowRekeys } from "../tableStore";
import { hierarchyIds } from "./hierarchyIds";

export type { TreeExpansionState } from "@adapttable/core/binding";

/**
 * Options for {@link injectTreeExpansion}.
 *
 * @public
 */
export interface TreeExpansionOptions {
  /** The open node ids, when the host holds them. Omit to let the table. */
  readonly expandedIds?: MaybeSignalOptional<readonly string[]>;
  /** The nodes that start open, while the table holds them. */
  readonly defaultExpandedIds?: readonly string[];
  /** Told the next open ids whenever a node opens or closes. */
  readonly onExpandedIdsChange?: (ids: string[]) => void;
  /** The injector whose lifetime the state follows. */
  readonly injector?: Injector;
}

/**
 * Expansion state for a tree. A node starts closed unless
 * `defaultExpandedIds` names it.
 *
 * @param options - See {@link TreeExpansionOptions}.
 * @returns The state, as a signal.
 *
 * @public
 */
export function injectTreeExpansion(
  options: TreeExpansionOptions = {}
): Signal<TreeExpansionState> {
  if (!options.injector) assertInInjectionContext(injectTreeExpansion);
  const injector = options.injector ?? inject(Injector);
  const { ids, store, run } = hierarchyIds({
    ids: options.expandedIds,
    defaultIds: options.defaultExpandedIds,
    onChange: options.onExpandedIdsChange,
    injector,
  });
  const actions = treeExpansionActions(store);
  // An expanded node stays open under its new id.
  followRowRekeys(injector, (log) => {
    run(() => {
      store.update((open) => rekeyRowIdSet(open, log));
    });
  });
  const toggle = (id: string): void => {
    run(() => {
      actions.toggle(id);
    });
  };
  const expand = (id: string): void => {
    run(() => {
      actions.expand(id);
    });
  };
  const expandAll = (all: readonly string[]): void => {
    run(() => {
      actions.expandAll(all);
    });
  };
  const collapseAll = (): void => {
    run(() => {
      actions.collapseAll();
    });
  };
  return computed((): TreeExpansionState => {
    const expandedIds = ids();
    return {
      expandedIds,
      isExpanded: (id) => expandedIds.has(id),
      toggle,
      expand,
      expandAll,
      collapseAll,
    };
  });
}

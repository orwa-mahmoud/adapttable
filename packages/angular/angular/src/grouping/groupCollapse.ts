/**
 * Which row groups are closed, as a signal — core's collapse actions over a
 * controllable id set.
 */

import {
  groupCollapseActions,
  type GroupCollapseState,
} from "@adapttable/core/binding";
import {
  assertInInjectionContext,
  computed,
  inject,
  Injector,
  type Signal,
} from "@angular/core";

import type { MaybeSignalOptional } from "../store";
import { hierarchyIds } from "../tree/hierarchyIds";

export type { GroupCollapseState } from "@adapttable/core/binding";

/**
 * Options for {@link injectGroupCollapse}.
 *
 * @public
 */
export interface GroupCollapseOptions {
  /**
   * The collapsed group ids, when the host holds them. Omit to let the table
   * hold them.
   */
  readonly collapsedGroupIds?: MaybeSignalOptional<readonly string[]>;
  /** The group ids that start closed, while the table holds them. */
  readonly defaultCollapsedGroupIds?: readonly string[];
  /** Told the next collapsed ids whenever a group opens or closes. */
  readonly onCollapsedGroupIdsChange?: (ids: string[]) => void;
  /** The injector whose lifetime the state follows. */
  readonly injector?: Injector;
}

/**
 * Collapse state for row groups, at any depth. Groups start expanded, save
 * the ones `defaultCollapsedGroupIds` names; the state is ephemeral and never written to the URL.
 *
 * @param options - See {@link GroupCollapseOptions}.
 * @returns The state, as a signal.
 *
 * @public
 */
export function injectGroupCollapse(
  options: GroupCollapseOptions = {}
): Signal<GroupCollapseState> {
  if (!options.injector) assertInInjectionContext(injectGroupCollapse);
  const injector = options.injector ?? inject(Injector);
  const { ids, store, run } = hierarchyIds({
    ids: options.collapsedGroupIds,
    defaultIds: options.defaultCollapsedGroupIds,
    onChange: options.onCollapsedGroupIdsChange,
    injector,
  });
  const actions = groupCollapseActions(store);
  const toggle = (groupKey: string): void => {
    run(() => {
      actions.toggle(groupKey);
    });
  };
  const expandAll = (): void => {
    run(() => {
      actions.expandAll();
    });
  };
  const collapseAll = (groupKeys: readonly string[]): void => {
    run(() => {
      actions.collapseAll(groupKeys);
    });
  };
  const collapseToDepth = (
    depth: number,
    groups: readonly { key: string; level: number }[]
  ): void => {
    run(() => {
      actions.collapseToDepth(depth, groups);
    });
  };
  return computed((): GroupCollapseState => {
    const collapsedGroupIds = ids();
    return {
      collapsedGroupIds,
      isCollapsed: (groupKey) => collapsedGroupIds.has(groupKey),
      toggle,
      expandAll,
      collapseAll,
      collapseToDepth,
    };
  });
}

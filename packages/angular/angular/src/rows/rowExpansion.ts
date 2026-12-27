/**
 * Which rows have their detail panel open, as a signal. Several rows may be
 * open at once, keyed by row id, so an open panel survives sorting and
 * paging: a row that leaves the page re-opens when it returns.
 */

import {
  rekeyRowIdSet,
  type RowExpansionState,
  toggleId,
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
import { hierarchyIds } from "../tree/hierarchyIds";

export type { RowExpansionState } from "@adapttable/core/binding";

/**
 * Options for {@link injectRowExpansion}.
 *
 * @public
 */
export interface RowExpansionOptions {
  /** The ids of the open rows, when the host holds them. */
  readonly expandedIds?: MaybeSignalOptional<readonly string[]>;
  /** Row ids whose panel starts open, while the table holds them. */
  readonly defaultExpandedIds?: readonly string[];
  /** Told the next open ids whenever a panel opens or closes. */
  readonly onExpandedIdsChange?: (ids: string[]) => void;
  /** The injector whose lifetime the state follows. */
  readonly injector?: Injector;
}

/**
 * Row-expansion state for a detail panel or a nested table.
 *
 * @param options - See {@link RowExpansionOptions}.
 * @returns The state, as a signal.
 *
 * @public
 */
export function injectRowExpansion(
  options: RowExpansionOptions = {}
): Signal<RowExpansionState> {
  if (!options.injector) assertInInjectionContext(injectRowExpansion);
  const injector = options.injector ?? inject(Injector);
  const { ids, store, run } = hierarchyIds({
    ids: options.expandedIds,
    defaultIds: options.defaultExpandedIds,
    onChange: options.onExpandedIdsChange,
    injector,
  });
  // An open row stays open under its new id.
  followRowRekeys(injector, (log) => {
    run(() => {
      store.update((open) => rekeyRowIdSet(open, log));
    });
  });
  const toggle = (id: string): void => {
    run(() => {
      store.update((open) => toggleId(open, id));
    });
  };
  return computed((): RowExpansionState => {
    const expandedIds = ids();
    return {
      expandedIds,
      isExpanded: (id) => expandedIds.has(id),
      toggle,
    };
  });
}

/**
 * The table data controller for a table that composes its features: the
 * tiers and the filter runtime of `injectTableData`, with no filter engine
 * and no URL code of its own.
 */
import {
  assertInInjectionContext,
  computed,
  inject,
  Injector,
  type Signal,
  untracked,
} from "@angular/core";

import { injectLocalTableViewState } from "../url/localTableViewState";
import type {
  injectTableUrlStateFor,
  TableUrlState,
} from "../url/tableUrlState";
import { viewStateMutators } from "../url/viewStateMutators";
import {
  type TableDataOptions,
  type TableDataResult,
  tableDataWith,
  type TierViewInput,
} from "./tableData";

/**
 * Options for {@link injectTableDataLean}.
 *
 * @public
 */
export interface TableDataLeanOptions<TRow> extends Omit<
  TableDataOptions<TRow>,
  "urlSync"
> {
  /**
   * The view state a composed feature brings: `urlState()` over the address,
   * `savedViews()` over the adapter it captures. While it is `undefined` the
   * view lives in the table's store, and `urlAdapter` and `urlKey` are unread.
   */
  readonly viewState?: Signal<typeof injectTableUrlStateFor | undefined>;
}

/**
 * The view state a feature brings while it is composed, else the table's own.
 * Each keeps its state while the other is read.
 */
function composedViewState<TRow>(
  options: TableDataLeanOptions<TRow>,
  { active, mode, ...view }: TierViewInput
): TableUrlState {
  const local = injectLocalTableViewState(view);
  const brought = computed(() => options.viewState?.());
  const states = new Map<typeof injectTableUrlStateFor, TableUrlState>();
  const current = computed(() => {
    const bring = brought();
    if (bring === undefined) return local;
    let state = states.get(bring);
    if (state === undefined) {
      state = untracked(() =>
        bring(
          {
            ...view,
            urlAdapter: options.urlAdapter,
            urlKey: options.urlKey,
            urlSync: computed(() => active() && brought() === bring),
          },
          mode
        )
      );
      states.set(bring, state);
    }
    return state;
  });
  // Made while the table is, so its effects belong to the table's scope.
  untracked(current);
  return {
    state: computed(() => current().state()),
    ...viewStateMutators(current),
  };
}

/**
 * Resolve a table's data tier as `injectTableData` does, building filters
 * only with the `engine` it is given, and reading a URL only with the
 * `viewState` it is given. A table that composes neither loads neither.
 *
 * @param options - See {@link TableDataLeanOptions}.
 * @returns The source and the filter runtime.
 *
 * @public
 */
export function injectTableDataLean<TRow>(
  options: TableDataLeanOptions<TRow>
): TableDataResult<TRow> {
  if (!options.injector) assertInInjectionContext(injectTableDataLean);
  return tableDataWith(
    options,
    () => options.engine,
    (view) => composedViewState(options, view),
    options.injector ?? inject(Injector)
  );
}

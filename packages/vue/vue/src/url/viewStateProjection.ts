import type {
  ResolvedPaginationMode,
  TableViewStateConfig,
  TableViewStore,
} from "@adapttable/core";
import { retainItems } from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  onScopeDispose,
  shallowReadonly,
  type ShallowRef,
  shallowRef,
  toValue,
  watch,
} from "vue";

import { isHydrating, useExternalStore, useScopeActivity } from "../store";
import type {
  TableUrlActions,
  TableUrlState,
  UseTableUrlStateOptions,
} from "./useTableUrlState";

/** Every action of a view, by name: a name left out fails the type check. */
const ACTIONS: Readonly<Record<keyof TableUrlActions, 1>> = {
  setPage: 1,
  setLimit: 1,
  setSortLevels: 1,
  setGroupBy: 1,
  initializeGroupBy: 1,
  setGroupAggregateOverrides: 1,
  toggleSortLevel: 1,
  setSearch: 1,
  setExtra: 1,
  setExtras: 1,
  setFilterTree: 1,
  clearExtras: 1,
  clearAll: 1,
};

/**
 * A view's actions, all carried out by one function.
 *
 * @param run - Carries out the action of that name with those arguments.
 * @returns The actions, each the same function for as long as they are kept.
 */
export function viewActions(
  run: (name: keyof TableUrlActions, args: readonly unknown[]) => void
): TableUrlActions {
  return Object.fromEntries(
    (Object.keys(ACTIONS) as (keyof TableUrlActions)[]).map((name) => [
      name,
      (...args: readonly unknown[]) => {
        run(name, args);
      },
    ])
  ) as TableUrlActions;
}

/**
 * Project a view-state store into a scope: configure it from the options,
 * follow its snapshot, claim its namespace while active, and wrap its
 * mutators so an inactive scope still reads the new state.
 *
 * @param current - The store, which the caller may swap.
 * @param options - The view options the store is configured from.
 * @param paginationMode - How the source loads rows; infinite keeps `page`
 *   and `limit` out of the URL.
 * @returns The state and its mutators.
 */
export function useViewStoreProjection(
  current: ShallowRef<TableViewStore>,
  options: ComputedRef<
    Pick<
      UseTableUrlStateOptions,
      "defaults" | "numberExtraKeys" | "arrayExtraKeys"
    >
  >,
  paginationMode?: MaybeRefOrGetter<ResolvedPaginationMode>
): TableUrlState {
  let numberExtraKeys: readonly string[] | undefined;
  let arrayExtraKeys: readonly string[] | undefined;
  const config = computed((): TableViewStateConfig => {
    numberExtraKeys = retainItems(
      numberExtraKeys,
      toValue(options.value.numberExtraKeys)
    );
    arrayExtraKeys = retainItems(
      arrayExtraKeys,
      toValue(options.value.arrayExtraKeys)
    );
    return {
      defaults: toValue(options.value.defaults),
      numberExtraKeys,
      arrayExtraKeys,
      paginationMode: toValue(paginationMode),
    };
  });
  // Configure before projecting the store, including when only config changes.
  watch(
    [current, config],
    ([store, value]) => {
      store.configure(value);
    },
    {
      immediate: true,
      flush: "sync",
    }
  );
  const external = useExternalStore(current);
  const active = useScopeActivity();
  // The first draw over a server's markup is the one the server made; the
  // state follows the address once the component is mounted.
  let asServed = isHydrating();
  const read = () =>
    asServed ? current.value.getServerSnapshot() : current.value.getSnapshot();
  const state = shallowRef(read());
  watch(
    [external, config, current, active],
    () => {
      if (active.value) asServed = false;
      state.value = read();
    },
    { immediate: true, flush: "sync" }
  );
  watch(
    [current, active],
    ([store, enabled], _previous, onCleanup) => {
      if (enabled) onCleanup(store.claimNamespace());
    },
    { immediate: true, flush: "sync" }
  );
  let disposed = false;
  onScopeDispose(() => {
    disposed = true;
  });
  // While active, the new state reaches `state` when the store publishes it:
  // at the end of this action, or of the table's batch the action runs
  // inside. Without a subscription (on the server, or while inactive) it is
  // read here.
  function mutate(run: () => void): void {
    if (disposed) return;
    run();
    if (!active.value) state.value = read();
  }
  return {
    state: shallowReadonly(state),
    ...viewActions((name, args) =>
      mutate(() => {
        Reflect.apply(current.value[name], current.value, args);
      })
    ),
  };
}

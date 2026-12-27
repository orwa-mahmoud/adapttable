/**
 * Children fetched when a node is opened. One controller follows the loads of
 * a tree through every new loader function; a load the tree was hidden or
 * removed during settles nothing.
 */
import { type LazyChildrenOptions } from "@adapttable/core";
import {
  createLazyChildrenController,
  type LazyChildrenState,
} from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  toValue,
  watch,
} from "vue";

import { requireScope, useExternalStore, useScopeActivity } from "../store";
export interface UseLazyChildrenOptions<
  TRow,
> extends LazyChildrenOptions<TRow> {
  readonly enabled?: MaybeRefOrGetter<boolean>;
}
export function useLazyChildren<TRow>(
  input: MaybeRefOrGetter<UseLazyChildrenOptions<TRow>>
): ComputedRef<LazyChildrenState<TRow>> {
  requireScope("useLazyChildren");
  const options = computed(() => toValue(input));
  const active = useScopeActivity();
  const controller = createLazyChildrenController(options.value);
  const enabled = computed(
    () => active.value && toValue(options.value.enabled) !== false
  );
  watch(options, controller.configure, { flush: "sync" });
  watch(
    enabled,
    (live, _previous, onCleanup) => {
      if (live) onCleanup(controller.connect());
    },
    { immediate: true, flush: "sync" }
  );
  const snapshot = useExternalStore(controller);
  return computed(() => ({
    ...snapshot.value,
    loadIfNeeded: (row) => {
      if (enabled.value) controller.loadIfNeeded(row);
    },
  }));
}
export type { LazyChildrenState } from "@adapttable/core/binding";

/** Row pin URL state uses the same neutral codec and namespace as Saved Views. */
import { type RowPinState, type UrlStateAdapter } from "@adapttable/core";
import { rowPinningSlice } from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  toValue,
} from "vue";

import {
  type MaybeRefOrGetterOptional,
  requireScope,
  useScopeActivity,
} from "../store";
import { type UrlSliceOptions, useUrlSlice } from "./useUrlSlice";
export type { RowPinState, UrlStateAdapter } from "@adapttable/core";

export interface UseRowPinningUrlStateOptions {
  readonly enabled?: MaybeRefOrGetter<boolean>;
  readonly urlAdapter?: MaybeRefOrGetterOptional<UrlStateAdapter>;
  readonly urlSync?: MaybeRefOrGetterOptional<boolean>;
  readonly urlKey?: MaybeRefOrGetterOptional<string>;
}
export interface UseRowPinningUrlStateResult {
  readonly pinnedRowIds: ComputedRef<RowPinState>;
  readonly onPinnedRowIdsChange: (next: RowPinState) => void;
}
/**
 * {@link useRowPinningUrlState} for a table, which knows whether the server
 * read the address too.
 */
export function useRowPinningSlice(
  input: MaybeRefOrGetter<
    UseRowPinningUrlStateOptions & Pick<UrlSliceOptions, "serverSearch">
  >
): UseRowPinningUrlStateResult {
  const active = useScopeActivity();
  const slice = useUrlSlice(
    input,
    rowPinningSlice,
    {},
    () => active.value && toValue(toValue(input).enabled) !== false
  );
  return {
    pinnedRowIds: computed(() => slice.value.value),
    onPinnedRowIdsChange: slice.set,
  };
}
/** Replaceable backend and namespace; no browser listener during SSR. @public */
export function useRowPinningUrlState(
  input: MaybeRefOrGetter<UseRowPinningUrlStateOptions> = {}
): UseRowPinningUrlStateResult {
  requireScope("useRowPinningUrlState");
  return useRowPinningSlice(input);
}

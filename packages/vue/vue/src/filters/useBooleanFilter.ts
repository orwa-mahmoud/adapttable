import type {
  BooleanFieldWidget,
  FilterDef,
  FilterFormSource,
} from "@adapttable/core";
import { booleanFilterWidget } from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  toValue,
} from "vue";

import { useFilterActionOwner } from "./filterActionOwner";

export function useBooleanFilter<TRow>(
  definition: MaybeRefOrGetter<FilterDef<TRow>>,
  input: MaybeRefOrGetter<FilterFormSource<TRow>>
): ComputedRef<BooleanFieldWidget> {
  const owner = useFilterActionOwner(definition, input);
  return computed(() =>
    booleanFilterWidget(toValue(definition), owner.value.source)
  );
}

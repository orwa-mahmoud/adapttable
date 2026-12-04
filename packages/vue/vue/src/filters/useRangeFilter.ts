import {
  defaultFilterRegistry,
  type FilterDef,
  type FilterFormSource,
  filterStateKeys,
  type RangeFieldWidget,
  type RangeOp,
  stableKey,
} from "@adapttable/core";
import {
  initialRangeFilterOp,
  rangeFilterWidget,
} from "@adapttable/core/binding";
import {
  computed,
  type ComputedRef,
  type MaybeRefOrGetter,
  shallowRef,
  toValue,
  watch,
} from "vue";

import { requireScope } from "../store";
import { useFilterActionOwner } from "./filterActionOwner";

export function useRangeFilter<TRow>(
  definition: MaybeRefOrGetter<FilterDef<TRow>>,
  input: MaybeRefOrGetter<FilterFormSource<TRow>>
): ComputedRef<RangeFieldWidget> {
  requireScope("useRangeFilter");
  const owner = useFilterActionOwner(definition, input);
  const chosen = shallowRef<RangeOp | null>();
  // A local choice can have empty operands and therefore no persisted token.
  // Only outside updates should replace that preview with the stored range.
  let writing = false;
  watch(
    [
      () => toValue(definition).key,
      () => toValue(definition).type,
      () => {
        const def = toValue(definition);
        const extra = toValue(input).extra;
        return stableKey(
          filterStateKeys(def, defaultFilterRegistry).map((key) => extra[key])
        );
      },
    ],
    () => {
      if (!writing) chosen.value = undefined;
    },
    { flush: "sync" }
  );
  return computed(() => {
    const def = toValue(definition);
    const own = owner.value;
    const source = own.source;
    const op =
      chosen.value === undefined
        ? initialRangeFilterOp(def, source.extra)
        : (chosen.value ?? undefined);
    const widget = rangeFilterWidget(def, source, op);
    return {
      ...widget,
      write: (nextOp, a, b) => {
        writing = true;
        try {
          widget.write(nextOp, a, b);
        } finally {
          writing = false;
        }
      },
      setOp: (next: RangeOp | undefined) => {
        if (own.allowed()) chosen.value = next ?? null;
      },
    };
  });
}

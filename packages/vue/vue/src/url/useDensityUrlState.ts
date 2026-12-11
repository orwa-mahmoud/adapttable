import { type TableDensity } from "@adapttable/core";
import { type MaybeRefOrGetter, toValue } from "vue";

import type { MaybeRefOrGetterOptional } from "../store";
import { type UrlSliceOptions, useUrlSlice } from "./useUrlSlice";

import { densitySlice } from "@adapttable/core/binding";

export interface UseDensityUrlStateOptions extends UrlSliceOptions {
  readonly defaultDensity?: MaybeRefOrGetterOptional<TableDensity>;
}
export function useDensityUrlState(
  input: MaybeRefOrGetter<UseDensityUrlStateOptions> = {},
  activity?: MaybeRefOrGetter<boolean>
) {
  const slice = useUrlSlice(
    input,
    densitySlice,
    () => ({ defaultDensity: toValue(toValue(input).defaultDensity) }),
    activity
  );
  return {
    density: slice.value,
    onDensityChange: slice.set,
    flush: slice.flush,
  };
}
export type UseDensityUrlStateResult = ReturnType<typeof useDensityUrlState>;

import type { StaticTableFeature } from "@adapttable/vue";
import { extendFeature, rowActionsDraw } from "@adapttable/vue/adapter";
import {
  rowPinning as bindingRowPinning,
  type RowPinningFeatureOptions,
} from "@adapttable/vue/features";

import QuasarRowActions from "./table/QuasarRowActions.vue";

/** Pin controls share the same single native action presentation as rowActions(). */
export function rowPinning(
  options: RowPinningFeatureOptions = {}
): StaticTableFeature {
  return extendFeature(bindingRowPinning(options), [
    rowActionsDraw(QuasarRowActions),
  ]);
}
export type { RowPinningFeatureOptions } from "@adapttable/vue/features";

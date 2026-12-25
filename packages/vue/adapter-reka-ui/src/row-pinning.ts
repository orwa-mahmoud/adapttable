import type { StaticTableFeature } from "@adapttable/vue";
import { extendFeature, rowActionsDraw } from "@adapttable/vue/adapter";
import {
  rowPinning as bindingRowPinning,
  type RowPinningFeatureOptions,
} from "@adapttable/vue/features";

import { RekaRowActions } from "./controls/RekaRowActions";

/** Pin controls share the same single native action presentation as rowActions(). */
export function rowPinning(
  options: RowPinningFeatureOptions = {}
): StaticTableFeature {
  return extendFeature(bindingRowPinning(options), [
    rowActionsDraw(RekaRowActions),
  ]);
}

/** Row pinning, whose pin controls are drawn as this kit's row actions. */
import type { StaticTableFeature } from "@adapttable/vue";
import { extendFeature } from "@adapttable/vue/adapter";
import {
  rowPinning as bindingRowPinning,
  type RowPinningFeatureOptions,
} from "@adapttable/vue/features";

import { ROW_ACTIONS_DRAW } from "./rowActionsDraw";

/** Controlled or URL-backed pinning. Grouped and tree tables refuse data pins. @public */
export function rowPinning(
  options: RowPinningFeatureOptions = {}
): StaticTableFeature {
  return extendFeature(bindingRowPinning(options), [ROW_ACTIONS_DRAW]);
}

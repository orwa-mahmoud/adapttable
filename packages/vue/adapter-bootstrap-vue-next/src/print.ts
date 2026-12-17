import { type PrintOptions, type StaticTableFeature } from "@adapttable/vue";
import {
  extendFeature,
  PRINT_CONTROL,
  PrintChrome,
  slotRender,
} from "@adapttable/vue/adapter";
import { print as bindingPrint } from "@adapttable/vue/features";

import { bvnActionSlots } from "./actions/bvnActionSlots";

export function print(
  onPrint: () => void,
  options: PrintOptions = {}
): StaticTableFeature {
  return extendFeature(bindingPrint(onPrint, options), [
    slotRender(PRINT_CONTROL, (props) =>
      PrintChrome({ ...props, slots: bvnActionSlots })
    ),
  ]);
}

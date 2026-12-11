import type { PrintOptions } from "@adapttable/vue";
import type { StaticTableFeature } from "@adapttable/vue";
import {
  extendFeature,
  PRINT_CONTROL,
  PrintChrome,
  slotRender,
} from "@adapttable/vue/adapter";
import { print as bindingPrint } from "@adapttable/vue/features";
import { h } from "vue";

import { headlessButton } from "./controls/basic";

export function print(
  onPrint: () => void,
  options: PrintOptions = {}
): StaticTableFeature {
  return extendFeature(bindingPrint(onPrint, options), [
    slotRender(PRINT_CONTROL, (props) =>
      h(PrintChrome, {
        ...props,
        slots: { Button: ({ attrs, label }) => headlessButton(attrs, label) },
      })
    ),
  ]);
}

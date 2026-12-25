import type { StaticTableFeature } from "@adapttable/vue";
import {
  COMMAND_PALETTE_CONTROL,
  createKitCommandPalette,
  extendFeature,
  slotRender,
} from "@adapttable/vue/adapter";
import { commandPalette as bindingCommandPalette } from "@adapttable/vue/features";
import { h } from "vue";

import {
  elementActionButton,
  elementPaletteSlots,
} from "./actions/elementRemainingControls";
const ElementCommandPaletteControl = /* @__PURE__ */ createKitCommandPalette(
  "ElementCommandPaletteControl",
  {
    useSlots: (props) =>
      elementPaletteSlots(
        () => props.classNames ?? {},
        () => props.container,
        () => props.dir
      ),
    button: (attrs, label) => elementActionButton({ attrs, label }),
  }
);
export function commandPalette(
  options: Parameters<typeof bindingCommandPalette>[0] = true
): StaticTableFeature {
  return extendFeature(bindingCommandPalette(options), [
    slotRender(COMMAND_PALETTE_CONTROL, (props) =>
      h(ElementCommandPaletteControl, props)
    ),
  ]);
}
export type { CommandPaletteOptions } from "@adapttable/vue/features";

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
  bvnActionButton,
  bvnPaletteSlots,
} from "./actions/bvnRemainingControls";
const BvnCommandPaletteControl = /* @__PURE__ */ createKitCommandPalette(
  "BvnCommandPaletteControl",
  {
    useSlots: (props) =>
      bvnPaletteSlots(
        () => props.classNames ?? {},
        () => props.container,
        () => props.dir
      ),
    button: (attrs, label) => bvnActionButton({ attrs, label }),
  }
);
export function commandPalette(
  options: Parameters<typeof bindingCommandPalette>[0] = true
): StaticTableFeature {
  return extendFeature(bindingCommandPalette(options), [
    slotRender(COMMAND_PALETTE_CONTROL, (props) =>
      h(BvnCommandPaletteControl, props)
    ),
  ]);
}
export type { CommandPaletteOptions } from "@adapttable/vue/features";

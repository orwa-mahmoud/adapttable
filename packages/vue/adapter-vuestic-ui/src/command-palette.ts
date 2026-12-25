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
  vuesticActionButton,
  vuesticPaletteSlots,
} from "./actions/vuesticRemainingControls";
const VuesticCommandPaletteControl = /* @__PURE__ */ createKitCommandPalette(
  "VuesticCommandPaletteControl",
  {
    useSlots: (props) =>
      vuesticPaletteSlots(
        () => props.classNames ?? {},
        () => props.container,
        () => props.dir
      ),
    button: (attrs, label) => vuesticActionButton({ attrs, label }),
  }
);
export function commandPalette(
  options: Parameters<typeof bindingCommandPalette>[0] = true
): StaticTableFeature {
  return extendFeature(bindingCommandPalette(options), [
    slotRender(COMMAND_PALETTE_CONTROL, (props) =>
      h(VuesticCommandPaletteControl, props)
    ),
  ]);
}
export type { CommandPaletteOptions } from "@adapttable/vue/features";

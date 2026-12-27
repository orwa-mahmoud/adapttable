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
  antdActionButton,
  antdPaletteSlots,
} from "./actions/antdRemainingControls";
const AntdCommandPaletteControl = /* @__PURE__ */ createKitCommandPalette(
  "AntdCommandPaletteControl",
  {
    useSlots: (props) =>
      antdPaletteSlots(
        () => props.classNames ?? {},
        () => props.container,
        () => props.dir
      ),
    button: (attrs, label) => antdActionButton({ attrs, label }),
  }
);
export function commandPalette(
  options: Parameters<typeof bindingCommandPalette>[0] = true
): StaticTableFeature {
  return extendFeature(bindingCommandPalette(options), [
    slotRender(COMMAND_PALETTE_CONTROL, (props) =>
      h(AntdCommandPaletteControl, props)
    ),
  ]);
}
export type { CommandPaletteOptions } from "@adapttable/vue/features";

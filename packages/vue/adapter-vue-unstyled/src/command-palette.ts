import { type StaticTableFeature } from "@adapttable/vue";
import {
  COMMAND_PALETTE_CONTROL,
  createKitCommandPalette,
  extendFeature,
  slotRender,
} from "@adapttable/vue/adapter";
import { commandPalette as bindingCommandPalette } from "@adapttable/vue/features";
import { h } from "vue";

import {
  nativeActionButton,
  nativePaletteSlots,
} from "./actions/nativeControls";
const NativeCommandPalette = /* @__PURE__ */ createKitCommandPalette(
  "NativeCommandPalette",
  {
    useSlots: (props) => nativePaletteSlots(() => props.classNames ?? {}),
    button: (attrs, label) => nativeActionButton({ attrs, label }),
  }
);
export function commandPalette(
  options: Parameters<typeof bindingCommandPalette>[0] = true
): StaticTableFeature {
  return extendFeature(bindingCommandPalette(options), [
    slotRender(COMMAND_PALETTE_CONTROL, (props) =>
      h(NativeCommandPalette, props)
    ),
  ]);
}
export type { CommandPaletteOptions } from "@adapttable/vue/features";

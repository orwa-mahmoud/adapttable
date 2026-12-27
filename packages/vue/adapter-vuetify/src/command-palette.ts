import type { StaticTableFeature } from "@adapttable/vue";
import {
  COMMAND_PALETTE_CONTROL,
  createKitCommandPalette,
  extendFeature,
  managedCommandPaletteSurface,
  slotRender,
  toVueAttrs,
} from "@adapttable/vue/adapter";
import { commandPalette as bindingCommandPalette } from "@adapttable/vue/features";
import { h } from "vue";
import { VListItem } from "vuetify/components/VList";

import VuetifyCommandInput from "./actions/VuetifyCommandInput.vue";
import { VuetifyCommandSurface } from "./actions/VuetifyCommandSurface";
import { vuetifyButton } from "./controls";

export const CommandPalette = /* @__PURE__ */ createKitCommandPalette(
  "VuetifyCommandPalette",
  {
    useSlots: (props) => ({
      Surface: managedCommandPaletteSurface((control) =>
        h(VuetifyCommandSurface, {
          control,
          dir: props.dir,
          container: props.container,
        })
      ),
      Input: ({ inputProps }) =>
        h(VuetifyCommandInput, {
          control: inputProps,
          className: props.classNames?.commandInput,
        }),
      Item: ({ command, active, itemProps }) =>
        h(
          VListItem,
          {
            ...toVueAttrs(itemProps),
            link: true,
            disabled: command.disabled,
            active,
            tabindex: -1,
            class: props.classNames?.commandItem,
          },
          () => command.label
        ),
      Empty: ({ message }) =>
        h(
          "p",
          {
            "data-adapttable-part": "command-empty",
            class: props.classNames?.commandEmpty,
          },
          message
        ),
    }),
    button: vuetifyButton,
  }
);
export function commandPalette(
  options: Parameters<typeof bindingCommandPalette>[0] = true
): StaticTableFeature {
  return extendFeature(bindingCommandPalette(options), [
    slotRender(COMMAND_PALETTE_CONTROL, (props) => h(CommandPalette, props)),
  ]);
}
export type { CommandPaletteOptions } from "@adapttable/vue/features";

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
import { ark } from "@ark-ui/vue/factory";
import { h } from "vue";

import { ArkCommandDialog } from "./actions/CommandDialog";
import { arkButton, arkInput } from "./controls/basic";

const CommandPaletteControl = /* @__PURE__ */ createKitCommandPalette(
  "ArkCommandPaletteControl",
  {
    useSlots: (props) => ({
      Surface: managedCommandPaletteSurface((control) =>
        h(ArkCommandDialog, {
          ...control,
          dir: props.dir,
          container: props.container,
        })
      ),
      Input: ({ inputProps: { value, onChange, ...attrs } }) =>
        arkInput({
          value,
          onChange,
          attrs: {
            ...toVueAttrs(attrs),
            class: props.classNames?.commandInput,
          },
        }),
      Item: ({ command, itemProps }) =>
        h(
          ark.div,
          {
            ...toVueAttrs(itemProps),
            class: [
              "adapttable-ark-ui-command-item",
              props.classNames?.commandItem,
            ],
          },
          { default: () => command.label }
        ),
      Empty: ({ message }) =>
        h(
          "p",
          {
            "data-adapttable-part": "command-empty",
            class: [
              "adapttable-ark-ui-command-empty",
              props.classNames?.commandEmpty,
            ],
          },
          message
        ),
    }),
    button: arkButton,
  }
);

export function commandPalette(
  options: Parameters<typeof bindingCommandPalette>[0] = true
): StaticTableFeature {
  return extendFeature(bindingCommandPalette(options), [
    slotRender(COMMAND_PALETTE_CONTROL, (props) =>
      h(CommandPaletteControl, props)
    ),
  ]);
}
export type { CommandPaletteOptions } from "@adapttable/vue/features";

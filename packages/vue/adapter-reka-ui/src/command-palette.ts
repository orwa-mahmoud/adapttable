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
import { Primitive } from "reka-ui";
import { h } from "vue";

import { RekaCommandDialog } from "./actions/CommandDialog";
import { rekaButton, rekaInput } from "./controls/basic";

const CommandPaletteControl = /* @__PURE__ */ createKitCommandPalette(
  "RekaCommandPaletteControl",
  {
    useSlots: (props) => ({
      Surface: managedCommandPaletteSurface((control) =>
        h(RekaCommandDialog, {
          ...control,
          dir: props.dir,
          container: props.container,
        })
      ),
      Input: ({ inputProps: { value, onChange, ...attrs } }) =>
        rekaInput({
          value,
          onChange,
          attrs: {
            ...toVueAttrs(attrs),
            class: props.classNames?.commandInput,
          },
        }),
      Item: ({ command, itemProps }) =>
        h(
          Primitive,
          {
            as: "div",
            ...toVueAttrs(itemProps),
            class: ["at-reka-command-item", props.classNames?.commandItem],
          },
          { default: () => command.label }
        ),
      Empty: ({ message }) =>
        h(
          "p",
          {
            "data-adapttable-part": "command-empty",
            class: ["at-reka-command-empty", props.classNames?.commandEmpty],
          },
          message
        ),
    }),
    button: rekaButton,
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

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

import { HeadlessCommandDialog } from "./actions/CommandDialog";
import { headlessButton, headlessInput } from "./controls/basic";
import { HeadlessPrimitive } from "./controls/primitive";

const CommandPaletteControl = /* @__PURE__ */ createKitCommandPalette(
  "HeadlessCommandPaletteControl",
  {
    useSlots: (props) => ({
      Surface: managedCommandPaletteSurface((control) =>
        h(HeadlessCommandDialog, {
          ...control,
          dir: props.dir,
          container: props.container,
        })
      ),
      Input: ({ inputProps: { value, onChange, ...attrs } }) =>
        headlessInput({
          value,
          onChange,
          attrs: {
            ...toVueAttrs(attrs),
            class: props.classNames?.commandInput,
          },
        }),
      Item: ({ command, itemProps }) =>
        h(
          HeadlessPrimitive,
          {
            as: "div",
            ...toVueAttrs(itemProps),
            class: ["at-headless-command-item", props.classNames?.commandItem],
          },
          { default: () => command.label }
        ),
      Empty: ({ message }) =>
        h(
          "p",
          {
            "data-adapttable-part": "command-empty",
            class: [
              "at-headless-command-empty",
              props.classNames?.commandEmpty,
            ],
          },
          message
        ),
    }),
    button: headlessButton,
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

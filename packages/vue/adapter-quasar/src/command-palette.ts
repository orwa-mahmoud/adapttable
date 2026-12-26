import type { StaticTableFeature } from "@adapttable/vue";
import {
  COMMAND_PALETTE_CONTROL,
  createKitCommandPalette,
  extendFeature,
  managedCommandPaletteSurface,
  slotRender,
} from "@adapttable/vue/adapter";
import { commandPalette as bindingCommandPalette } from "@adapttable/vue/features";
import { QItem, QItemSection } from "quasar";
import { h } from "vue";

import { QuasarCommandSurface } from "./actions/QuasarCommandSurface";
import { quasarAttrs } from "./controls/controlAttrs";
import QuasarButton from "./controls/QuasarButton.vue";
import QuasarInput from "./controls/QuasarInput.vue";

export const CommandPalette = /* @__PURE__ */ createKitCommandPalette(
  "QuasarCommandPalette",
  {
    useSlots: (props) => ({
      Surface: managedCommandPaletteSurface((control) =>
        h(QuasarCommandSurface, { control, dir: props.dir })
      ),
      Input: ({ inputProps: { value, onChange, ref, ...attrs } }) =>
        h(QuasarInput, {
          control: {
            value,
            onChange,
            label: attrs["aria-label"],
            attrs: {
              ...attrs,
              autofocus: true,
              class: props.classNames?.commandInput,
              ref,
            },
          },
        }),
      Item: ({ command, active, itemProps }) =>
        h(
          QItem,
          {
            ...quasarAttrs(itemProps),
            clickable: true,
            disable: command.disabled,
            active,
            tabindex: -1,
            class: props.classNames?.commandItem,
          },
          () => h(QItemSection, {}, () => command.label)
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
    button: (attrs, label) => h(QuasarButton, { attrs, label }),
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

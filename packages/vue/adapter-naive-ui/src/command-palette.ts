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
import { NText } from "naive-ui";
import { h } from "vue";

import { NaivePaletteSurface } from "./actions/NaivePaletteSurface";
import { naiveButton } from "./controls/button";
import { naiveInput } from "./controls/input";

const NaiveCommandPalette = /* @__PURE__ */ createKitCommandPalette(
  "NaiveCommandPalette",
  {
    useSlots: (props) => ({
      Surface: managedCommandPaletteSurface((control) =>
        h(NaivePaletteSurface, {
          control,
          container: props.container,
          dir: props.dir,
        })
      ),
      Input: ({ inputProps }) => {
        const { value, onChange, ref, ...attrs } = inputProps;
        return naiveInput({
          value,
          onChange,
          attrs: {
            ...toVueAttrs(attrs),
            ref,
            class: props.classNames?.commandInput,
          },
        });
      },
      Item: (control) =>
        naiveButton(
          {
            ...toVueAttrs(control.itemProps),
            class: props.classNames?.commandItem,
            tabindex: -1,
            disabled: control.command.disabled,
          },
          control.command.label
        ),
      Empty: (control) =>
        h(
          NText,
          {
            "data-adapttable-part": "command-empty",
            class: props.classNames?.commandEmpty,
          },
          { default: () => control.message }
        ),
    }),
    button: naiveButton,
  }
);
export function commandPalette(
  options: Parameters<typeof bindingCommandPalette>[0] = true
): StaticTableFeature {
  return extendFeature(bindingCommandPalette(options), [
    slotRender(COMMAND_PALETTE_CONTROL, (props) =>
      h(NaiveCommandPalette, props)
    ),
  ]);
}
export type { CommandPaletteOptions } from "@adapttable/vue/features";

import type {
  ColumnMenuButtonProps,
  ColumnMenuSlots,
} from "@adapttable/vue/adapter";
import { h, mergeProps } from "vue";

import { headlessButton, headlessInput } from "../controls/basic";
import { headlessManagedPanel } from "../controls/managedPanel";
import { headlessSelect } from "../controls/select";

const icons = {
  grip: "⠿",
  visible: "◉",
  hidden: "○",
  more: "⋯",
  rename: "✎",
};
/** The button's glyph: the pin outline, or the kit's character. */
function glyph(icon: NonNullable<ColumnMenuButtonProps["icon"]>) {
  return icon === "pin"
    ? pinGlyph()
    : h("span", { "aria-hidden": true }, icons[icon]);
}
/** A pin outline at the caption's size. */
function pinGlyph() {
  return h(
    "svg",
    {
      "aria-hidden": "true",
      width: "1em",
      height: "1em",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": 2,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    },
    [h("path", { d: "M8 3h8v6l2 3v2H6v-2l2-3V3ZM12 14v7" })]
  );
}
const button = ({
  attrs,
  label,
  icon,
  variant,
  compact,
}: ColumnMenuButtonProps) =>
  headlessButton(
    mergeProps(attrs, {
      class: [
        variant && "at-headless-button--" + variant,
        compact && "at-headless-button--compact",
      ],
    }),
    icon ? glyph(icon) : label
  );
export const headlessColumnMenuSlots: ColumnMenuSlots = {
  Trigger: button,
  Button: button,
  Input: (control) =>
    headlessInput({
      ...control,
      type:
        typeof control.attrs.type === "string" ? control.attrs.type : "text",
    }),
  Choice: headlessSelect,
  Panel: headlessManagedPanel,
};

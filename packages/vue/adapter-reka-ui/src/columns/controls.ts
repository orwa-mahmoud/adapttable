import {
  type ColumnMenuButtonProps,
  type ColumnMenuSlots,
  pinGlyph,
} from "@adapttable/vue/adapter";
import { h, mergeProps } from "vue";

import { rekaButton, rekaInput } from "../controls/basic";
import { rekaManagedPanel } from "../controls/managedPanel";
import { rekaSelect } from "../controls/select";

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
const button = ({
  attrs,
  label,
  icon,
  variant,
  compact,
}: ColumnMenuButtonProps) =>
  rekaButton(
    mergeProps(attrs, {
      class: [
        variant && "at-reka-button--" + variant,
        compact && "at-reka-button--compact",
      ],
    }),
    icon ? glyph(icon) : label
  );
export const rekaColumnMenuSlots: ColumnMenuSlots = {
  Trigger: button,
  Button: button,
  Input: (control) =>
    rekaInput({
      ...control,
      type:
        typeof control.attrs.type === "string" ? control.attrs.type : "text",
    }),
  Choice: rekaSelect,
  Panel: rekaManagedPanel,
};

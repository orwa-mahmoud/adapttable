import {
  type ColumnMenuButtonProps,
  type ColumnMenuSlots,
  managedOverlayPanel,
  pinGlyph,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuesticButton } from "../controls/button";
import { isElementRef } from "../controls/ref";
import VuesticInput from "../controls/VuesticInput.vue";
import { VuesticColumnChoice } from "./VuesticColumnChoice";
import { VuesticColumnMenuPanel } from "./VuesticColumnMenuPanel";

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
    : h("span", { "aria-hidden": "true" }, icons[icon]);
}
function button(control: ColumnMenuButtonProps) {
  return vuesticButton(
    {
      "aria-label": control.label,
      ...control.attrs,
      ...(control.compact ? { size: "small" } : {}),
      ...(control.variant === "quiet" ? { text: true } : {}),
      ...(control.variant === "primary" ? { tone: "primary" } : {}),
    },
    control.icon ? glyph(control.icon) : control.label
  );
}
export const vuesticColumnMenuSlots: ColumnMenuSlots = {
  Trigger: button,
  Button: button,
  Input: ({ attrs, value, onChange }) => {
    const nativeAttrs = Object.fromEntries(
      Object.entries(attrs).filter(([key]) => key !== "ref" && key !== "type")
    );
    return h(VuesticInput, {
      ...nativeAttrs,
      value,
      type: attrs.type === "search" ? "search" : "text",
      inputRef: isElementRef(attrs.ref) ? attrs.ref : undefined,
      onChange,
    });
  },
  Choice: (control) => h(VuesticColumnChoice, { control }),
  Panel: managedOverlayPanel((control) =>
    h(VuesticColumnMenuPanel, { control })
  ),
};

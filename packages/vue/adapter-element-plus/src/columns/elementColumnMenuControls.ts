import {
  type ColumnMenuButtonProps,
  type ColumnMenuSlots,
  managedOverlayPanel,
  pinGlyph,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { elementButton } from "../controls/button";
import ElementInput from "../controls/ElementInput.vue";
import { isElementRef } from "../controls/ref";
import { ElementColumnChoice } from "./ElementColumnChoice";
import { ElementColumnMenuPanel } from "./ElementColumnMenuPanel";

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
  return elementButton(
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
export const elementColumnMenuSlots: ColumnMenuSlots = {
  Trigger: button,
  Button: button,
  Input: ({ attrs, value, onChange }) => {
    const nativeAttrs = Object.fromEntries(
      Object.entries(attrs).filter(([key]) => key !== "ref" && key !== "type")
    );
    return h(ElementInput, {
      ...nativeAttrs,
      value,
      type: attrs.type === "search" ? "search" : "text",
      inputRef: isElementRef(attrs.ref) ? attrs.ref : undefined,
      onChange,
    });
  },
  Choice: (control) => h(ElementColumnChoice, { control }),
  Panel: managedOverlayPanel((control) =>
    h(ElementColumnMenuPanel, { control })
  ),
};

import {
  type ColumnMenuButtonProps,
  type ColumnMenuSlots,
  isElementRef,
  managedOverlayPanel,
  pinGlyph,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { elementButton } from "../controls/button";
import ElementInput from "../controls/ElementInput.vue";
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
  // A pinned column's pin button is Element Plus's filled primary button.
  const pinned =
    control.attrs["data-adapttable-part"] === "column-menu-pin" &&
    control.attrs["aria-pressed"] === true;
  return elementButton(
    {
      "aria-label": control.label,
      ...control.attrs,
      ...(control.compact ? { size: "small" } : {}),
      ...(control.variant === "quiet" && !pinned ? { text: true } : {}),
      ...(control.variant === "primary" || pinned ? { tone: "primary" } : {}),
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

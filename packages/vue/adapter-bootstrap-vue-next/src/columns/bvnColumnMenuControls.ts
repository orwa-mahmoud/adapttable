import {
  type ColumnMenuButtonProps,
  type ColumnMenuSlots,
  managedOverlayPanel,
  pinGlyph,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { bvnButton } from "../controls/button";
import BvnInput from "../controls/BvnInput.vue";
import { isElementRef } from "../controls/ref";
import { BvnColumnChoice } from "./BvnColumnChoice";
import { BvnColumnMenuPanel } from "./BvnColumnMenuPanel";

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
  return bvnButton(
    {
      "aria-label": control.label,
      ...control.attrs,
      ...(control.variant === "quiet" ? { text: true } : {}),
      ...(control.variant === "primary" ? { tone: "primary" } : {}),
    },
    control.icon ? glyph(control.icon) : control.label
  );
}
export const bvnColumnMenuSlots: ColumnMenuSlots = {
  Trigger: button,
  Button: button,
  Input: ({ attrs, value, onChange }) => {
    const nativeAttrs = Object.fromEntries(
      Object.entries(attrs).filter(([key]) => key !== "ref" && key !== "type")
    );
    return h(BvnInput, {
      ...nativeAttrs,
      value,
      type: attrs.type === "search" ? "search" : "text",
      inputRef: isElementRef(attrs.ref) ? attrs.ref : undefined,
      onChange,
    });
  },
  Choice: (control) => h(BvnColumnChoice, { control }),
  Panel: managedOverlayPanel((control) => h(BvnColumnMenuPanel, { control })),
};

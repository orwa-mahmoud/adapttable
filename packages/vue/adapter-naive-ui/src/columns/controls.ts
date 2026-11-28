import {
  type ColumnMenuButtonProps,
  type ColumnMenuSlots,
  managedOverlayPanel,
} from "@adapttable/vue/adapter";
import { NIcon } from "naive-ui";
import { h } from "vue";

import { naiveButton } from "../controls/button";
import { naiveInput } from "../controls/input";
import { naiveSelect } from "../controls/select";
import { NaiveManagedPopover } from "./NaiveManagedPopover";

const icons = {
  grip: "⠿",
  visible: "◉",
  hidden: "○",
  more: "⋯",
  rename: "✎",
};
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
function button({
  attrs,
  label,
  icon,
  variant,
  compact,
}: ColumnMenuButtonProps) {
  return naiveButton(
    attrs,
    icon
      ? h(
          NIcon,
          { "aria-hidden": true },
          { default: () => (icon === "pin" ? pinGlyph() : icons[icon]) }
        )
      : label,
    {
      ...(pinnedPin(icon, attrs) || variant === "primary"
        ? { type: "primary" }
        : {}),
      ...(variant === "quiet" ? { quaternary: true } : {}),
      ...(compact ? { size: "small" } : {}),
    }
  );
}

/** A pin button whose column is pinned takes the kit's primary emphasis. */
function pinnedPin(
  icon: ColumnMenuButtonProps["icon"],
  attrs: ColumnMenuButtonProps["attrs"]
): boolean {
  return icon === "pin" && attrs["aria-pressed"] === true;
}

export const naiveColumnMenuSlots: ColumnMenuSlots = {
  Trigger: button,
  Button: button,
  Input: naiveInput,
  Choice: naiveSelect,
  Panel: managedOverlayPanel((control) => h(NaiveManagedPopover, { control })),
};

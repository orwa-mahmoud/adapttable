import {
  type ActionButton,
  type CommandPaletteSlots,
  type ContextMenuSlots,
  managedCommandPaletteSurface,
  type SidePanelSlots,
  toVueAttrs,
} from "@adapttable/vue/adapter";
import { BDropdownDivider, BDropdownItemButton } from "bootstrap-vue-next";
import { h } from "vue";

import { bvnButton } from "../controls/button";
import BvnInput from "../controls/BvnInput.vue";
import { BvnCard } from "../presentation/BvnCard";
import { BvnCommandSurface } from "./BvnCommandSurface";
import { BvnContextSurface } from "./BvnContextSurface";
export const bvnActionButton = ({ attrs, label, icon }: ActionButton) =>
  bvnButton(attrs, [icon, label]);
export const bvnPaletteSlots = (
  names: () => Readonly<Record<string, string | undefined>> = () => ({}),
  container: () => HTMLElement | undefined = () => undefined,
  dir: () => "ltr" | "rtl" | undefined = () => undefined
): CommandPaletteSlots => ({
  Surface: managedCommandPaletteSurface((control) =>
    h(BvnCommandSurface, { control, container: container(), dir: dir() })
  ),
  Input: ({ inputProps }) => {
    const { onChange, ref, value, ...attrs } = inputProps;
    return h(BvnInput, {
      ...toVueAttrs(attrs),
      value,
      inputRef: (element) => {
        if (element instanceof HTMLInputElement || element === null)
          ref(element);
      },
      class: names().commandInput,
      onChange,
    });
  },
  Item: ({ command, itemProps }) =>
    bvnButton(
      {
        ...toVueAttrs(itemProps),
        class: names().commandItem,
        type: "button",
        tabindex: -1,
        disabled: command.disabled,
      },
      command.label
    ),
  Empty: ({ message }) =>
    h(
      "p",
      { "data-adapttable-part": "command-empty", class: names().commandEmpty },
      message
    ),
});
export const bvnContextMenuSlots = (
  names: () => Readonly<Record<string, string | undefined>> = () => ({}),
  dir: () => "ltr" | "rtl" | undefined = () => undefined
): ContextMenuSlots => ({
  Surface: (props) => h(BvnContextSurface, { ...props, dir: dir() }),
  Item: ({ item, onSelect }) =>
    h(
      BDropdownItemButton,
      {
        disabled: item.disabled,
        variant: item.danger ? "danger" : null,
        // The kit names its item button a menu; an item of a menu is a
        // menuitem.
        role: "menuitem",
        "aria-disabled": item.disabled,
        "data-danger": item.danger ? "" : undefined,
        "data-adapttable-part": "context-menu-item",
        buttonClass: names().contextMenuItem,
        onClick: () => onSelect(),
      },
      { default: () => item.label }
    ),
  Separator: () =>
    h(BDropdownDivider, {
      "data-adapttable-part": "context-menu-separator",
      dividerClass: names().contextMenuSeparator,
    }),
});
export const bvnSidePanelSlots = (
  names: () => Readonly<Record<string, string | undefined>> = () => ({})
): SidePanelSlots => {
  return {
    Frame: (props) => {
      return h(
        BvnCard,
        {
          attrs: {
            "data-adapttable-part": "side-panel",
            class: props.className,
            "data-side": props.side,
            style: { minWidth: "min(18rem,100%)", maxWidth: "100%" },
          },
        },
        { default: () => props.children }
      );
    },
    Tab: (props) =>
      bvnButton(
        { ...toVueAttrs(props.buttonProps), class: names().sidePanelTab },
        props.panel.label
      ),
    Close: (props) => {
      return bvnButton(
        {
          type: "button",
          "aria-label": props.label,
          "data-adapttable-part": "side-panel-close",
          class: names().sidePanelClose,
          onClick: props.onClose,
        },
        props.label
      );
    },
  };
};

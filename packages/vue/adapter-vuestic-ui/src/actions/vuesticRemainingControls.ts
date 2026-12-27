import {
  type ActionButton,
  type CommandPaletteSlots,
  type ContextMenuSlots,
  isComposingKey,
  managedCommandPaletteSurface,
  type SidePanelSlots,
  toVueAttrs,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuesticButton } from "../controls/button";
import { vuesticMenuItem, vuesticMenuSeparator } from "../controls/menu";
import VuesticInput from "../controls/VuesticInput.vue";
import { handledInside } from "../overlays/escape";
import { VuesticCard } from "../presentation/VuesticCard";
import { VuesticCommandSurface } from "./VuesticCommandSurface";
import { VuesticContextSurface } from "./VuesticContextSurface";
export const vuesticActionButton = ({ attrs, label, icon }: ActionButton) =>
  vuesticButton(attrs, [icon, label]);
export const vuesticPaletteSlots = (
  names: () => Readonly<Record<string, string | undefined>> = () => ({}),
  container: () => HTMLElement | undefined = () => undefined,
  dir: () => "ltr" | "rtl" | undefined = () => undefined
): CommandPaletteSlots => ({
  Surface: managedCommandPaletteSurface((control) =>
    h(VuesticCommandSurface, { control, container: container(), dir: dir() })
  ),
  Input: ({ inputProps }) => {
    const { onChange, ref, value, ...attrs } = inputProps;
    return h(VuesticInput, {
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
    vuesticButton(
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
export const vuesticContextMenuSlots = (
  names: () => Readonly<Record<string, string | undefined>> = () => ({}),
  dir: () => "ltr" | "rtl" | undefined = () => undefined
): ContextMenuSlots => ({
  Surface: (props) => h(VuesticContextSurface, { ...props, dir: dir() }),
  Item: ({ item, onSelect }) =>
    vuesticMenuItem(
      {
        disabled: item.disabled,
        "data-danger": item.danger ? "" : undefined,
        "data-adapttable-part": "context-menu-item",
        class: names().contextMenuItem,
        onClick: () => onSelect(),
      },
      item.label
    ),
  Separator: () =>
    vuesticMenuSeparator({
      "data-adapttable-part": "context-menu-separator",
      class: names().contextMenuSeparator,
    }),
});
export const vuesticSidePanelSlots = (
  names: () => Readonly<Record<string, string | undefined>> = () => ({})
): SidePanelSlots => {
  let closeChoice: (() => void) | undefined;
  return {
    Frame: (props) => {
      const close = closeChoice;
      return h(
        VuesticCard,
        {
          attrs: {
            "data-adapttable-part": "side-panel",
            class: props.className,
            "data-side": props.side,
            style: { minWidth: "min(18rem,100%)", maxWidth: "100%" },
            onKeydownCapture: (event: KeyboardEvent) => {
              const target = event.target;
              // An Escape on a closed select belongs to the panel; forward it to
              // the binding's current close callback before a control consumes it.
              if (
                event.key === "Escape" &&
                !handledInside(event) &&
                !isComposingKey(event) &&
                target instanceof Element &&
                target.getAttribute("role") === "combobox" &&
                target.getAttribute("aria-expanded") !== "true" &&
                !target.closest('[role="dialog"],[role="menu"]')
              ) {
                event.preventDefault();
                event.stopPropagation();
                close?.();
              }
            },
          },
        },
        { default: () => props.children }
      );
    },
    Tab: (props) =>
      vuesticButton(
        { ...toVueAttrs(props.buttonProps), class: names().sidePanelTab },
        props.panel.label
      ),
    Close: (props) => {
      closeChoice = props.onClose;
      return vuesticButton(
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

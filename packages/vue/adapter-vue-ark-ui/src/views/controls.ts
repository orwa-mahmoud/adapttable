import {
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
  savedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { arkButton } from "../controls/basic";
import { arkManagedPanel } from "../controls/managedPanel";
import type { DataTableClassNames } from "../types";
import { arkNameInput } from "./nameInput";

export const arkSavedMenuSlots: SavedViewsMenuSlots = {
  Trigger: ({ attrs, label }) => arkButton(attrs, label),
  Button: ({ attrs, label }) => arkButton(attrs, label),
  // An empty field has no name to clear, so its Escape closes the menu.
  Input: (control) => arkNameInput(control, control.value !== ""),
  Error: ({ attrs, text }) =>
    h(
      "div",
      {
        ...attrs,
        style: { color: "var(--adapttable-ark-ui-danger, #b91c1c)" },
      },
      text
    ),
  Panel: arkManagedPanel,
};

export function arkSavedPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return savedViewsPanelSlots(names, {
    surface: (attrs, children) => h("section", attrs, children()),
    button: ({ key, text, attrs, children }) =>
      arkButton({ key, title: text, ...attrs }, children),
    badge: ({ part, label }) =>
      h("span", { "data-adapttable-part": part }, label),
    input: ({ attrs, value, onChange, ref }) =>
      arkNameInput({ attrs: { ...attrs, ref }, value, onChange }, true),
  });
}

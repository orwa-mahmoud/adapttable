import {
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
  savedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { rekaButton, rekaInput } from "../controls/basic";
import { rekaManagedPanel } from "../controls/managedPanel";
import type { DataTableClassNames } from "../types";

export const rekaSavedMenuSlots: SavedViewsMenuSlots = {
  Trigger: ({ attrs, label }) => rekaButton(attrs, label),
  Button: ({ attrs, label }) => rekaButton(attrs, label),
  Input: rekaInput,
  Error: ({ attrs, text }) =>
    h(
      "div",
      { ...attrs, style: { color: "var(--at-reka-danger, #b91c1c)" } },
      text
    ),
  Panel: rekaManagedPanel,
};

export function rekaSavedPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return savedViewsPanelSlots(names, {
    surface: (attrs, children) => h("section", attrs, children()),
    button: ({ key, text, attrs, children }) =>
      rekaButton({ key, title: text, ...attrs }, children),
    badge: ({ part, label }) =>
      h("span", { "data-adapttable-part": part }, label),
    input: ({ attrs, value, onChange, ref }) =>
      rekaInput({ attrs: { ...attrs, ref }, value, onChange }),
  });
}

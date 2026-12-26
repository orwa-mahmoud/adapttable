import {
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
  savedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { headlessButton, headlessInput } from "../controls/basic";
import { headlessManagedPanel } from "../controls/managedPanel";
import type { DataTableClassNames } from "../types";

export const headlessSavedMenuSlots: SavedViewsMenuSlots = {
  Trigger: ({ attrs, label }) => headlessButton(attrs, label),
  Button: ({ attrs, label }) => headlessButton(attrs, label),
  Input: headlessInput,
  Error: ({ attrs, text }) =>
    h(
      "div",
      { ...attrs, style: { color: "var(--at-headless-danger, #b91c1c)" } },
      text
    ),
  Panel: headlessManagedPanel,
};

export function headlessSavedPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return savedViewsPanelSlots(names, {
    surface: (attrs, children) => h("section", attrs, children()),
    button: ({ key, text, attrs, children }) =>
      headlessButton({ key, title: text, ...attrs }, children),
    badge: ({ part, label }) =>
      h("span", { "data-adapttable-part": part }, label),
    input: ({ attrs, value, onChange, ref }) =>
      headlessInput({ attrs: { ...attrs, ref }, value, onChange }),
  });
}

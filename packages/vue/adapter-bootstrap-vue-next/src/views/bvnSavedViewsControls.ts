import {
  managedOverlayPanel,
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
  savedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { BBadge } from "bootstrap-vue-next";
import { h } from "vue";

import { BvnColumnMenuPanel } from "../columns/BvnColumnMenuPanel";
import { bvnButton } from "../controls/button";
import BvnInput from "../controls/BvnInput.vue";
import { withBvnHint } from "../controls/hint";
import { BvnCard } from "../presentation/BvnCard";
import type { DataTableClassNames } from "../types";
export const bvnSavedViewsMenuSlots: SavedViewsMenuSlots = {
  Trigger: ({ attrs, label }) => bvnButton(attrs, label),
  Button: ({ attrs, label }) => bvnButton(attrs, label),
  Input: ({ attrs, value, onChange }) =>
    h(BvnInput, { ...attrs, value, onChange }),
  Error: ({ attrs, text }) =>
    h("div", { ...attrs, class: ["small text-danger", attrs.class] }, text),
  Panel: managedOverlayPanel((control) =>
    h(BvnColumnMenuPanel, {
      control,
      initialFocus: 'input[data-adapttable-part="views-input"]',
    })
  ),
};
export function bvnSavedViewsPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return savedViewsPanelSlots(names, {
    surface: (attrs, children) => h(BvnCard, { attrs }, { default: children }),
    titleClass: "card-title h6",
    button: ({ key, text, name, disabled, attrs, children }) =>
      withBvnHint({ key, text, name, disabled }, (hint) =>
        bvnButton({ ...hint, type: "button", ...attrs }, children)
      ),
    badge: ({ part, label }) =>
      h(
        BBadge,
        {
          variant: part === "saved-view-default" ? "primary" : "secondary",
          "data-adapttable-part": part,
        },
        { default: () => label }
      ),
    input: ({ attrs, value, onChange, inputRef }) =>
      h(BvnInput, { ...attrs, inputRef, value, onChange }),
  });
}

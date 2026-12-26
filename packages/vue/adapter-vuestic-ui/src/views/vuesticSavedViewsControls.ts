import {
  managedOverlayPanel,
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
  savedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";
import { VaChip } from "vuestic-ui";

import { VuesticColumnMenuPanel } from "../columns/VuesticColumnMenuPanel";
import { vuesticButton } from "../controls/button";
import { withVuesticHint } from "../controls/hint";
import VuesticInput from "../controls/VuesticInput.vue";
import { VuesticCard } from "../presentation/VuesticCard";
import type { DataTableClassNames } from "../types";
export const vuesticSavedViewsMenuSlots: SavedViewsMenuSlots = {
  Trigger: ({ attrs, label }) => vuesticButton(attrs, label),
  Button: ({ attrs, label }) => vuesticButton(attrs, label),
  Input: ({ attrs, value, onChange }) =>
    h(VuesticInput, { ...attrs, value, onChange }),
  Error: ({ attrs, text }) =>
    h("div", { ...attrs, style: { color: "var(--va-danger, #e42222)" } }, text),
  Panel: managedOverlayPanel((control) =>
    h(VuesticColumnMenuPanel, {
      control,
      initialFocus: 'input[data-adapttable-part="views-input"]',
    })
  ),
};
export function vuesticSavedViewsPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return savedViewsPanelSlots(names, {
    surface: (attrs, children) =>
      h(VuesticCard, { attrs }, { default: children }),
    button: ({ key, text, name, disabled, attrs, children }) =>
      withVuesticHint({ key, text, name, disabled }, (hint) =>
        vuesticButton({ ...hint, type: "button", ...attrs }, children)
      ),
    badge: ({ part, label }) =>
      h(
        VaChip,
        {
          size: "small",
          outline: true,
          color: part === "saved-view-readonly" ? "secondary" : undefined,
          "data-adapttable-part": part,
        },
        { default: () => label }
      ),
    input: ({ attrs, value, onChange, inputRef }) =>
      h(VuesticInput, { ...attrs, inputRef, value, onChange }),
  });
}

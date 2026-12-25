import {
  managedOverlayPanel,
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
  savedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { ElTag, ElText } from "element-plus";
import { h } from "vue";

import { ElementColumnMenuPanel } from "../columns/ElementColumnMenuPanel";
import { elementButton } from "../controls/button";
import ElementInput from "../controls/ElementInput.vue";
import { withElementHint } from "../controls/hint";
import { ElementCard } from "../presentation/ElementCard";
import type { DataTableClassNames } from "../types";
export const elementSavedViewsMenuSlots: SavedViewsMenuSlots = {
  Trigger: ({ attrs, label }) => elementButton(attrs, label),
  Button: ({ attrs, label }) => elementButton(attrs, label),
  Input: ({ attrs, value, onChange }) =>
    h(ElementInput, { ...attrs, value, onChange }),
  Error: ({ attrs, text }) =>
    h(
      ElText,
      { ...attrs, tag: "div", type: "danger", size: "small" },
      { default: () => text }
    ),
  Panel: managedOverlayPanel((control) =>
    h(ElementColumnMenuPanel, {
      control,
      initialFocus: 'input[data-adapttable-part="views-input"]',
    })
  ),
};
export function elementSavedViewsPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return savedViewsPanelSlots(names, {
    surface: (attrs, children) =>
      h(ElementCard, { attrs }, { default: children }),
    button: ({ key, text, name, disabled, attrs, children }) =>
      withElementHint({ key, text, name, disabled }, (hint) =>
        elementButton({ ...hint, type: "button", ...attrs }, children)
      ),
    badge: ({ part, label }) =>
      h(ElTag, { "data-adapttable-part": part }, { default: () => label }),
    input: ({ attrs, value, onChange, inputRef }) =>
      h(ElementInput, { ...attrs, inputRef, value, onChange }),
  });
}

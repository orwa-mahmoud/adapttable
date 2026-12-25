import {
  managedOverlayPanel,
  type SavedViewsMenuSlots,
  type SavedViewsPanelSlots,
  savedViewsPanelSlots,
} from "@adapttable/vue/adapter";
import { Tag } from "ant-design-vue";
import { h } from "vue";

import { AntdColumnMenuPanel } from "../columns/AntdColumnMenuPanel";
import AntdInput from "../controls/AntdInput.vue";
import { antdButton } from "../controls/button";
import { withAntdHint } from "../controls/hint";
import { AntdCard } from "../presentation/AntdCard";
import type { DataTableClassNames } from "../types";
export const antdSavedViewsMenuSlots: SavedViewsMenuSlots = {
  Trigger: ({ attrs, label }) => antdButton(attrs, label),
  Button: ({ attrs, label }) => antdButton(attrs, label),
  Input: ({ attrs, value, onChange }) =>
    h(AntdInput, { ...attrs, value, onChange }),
  Error: ({ attrs, text }) =>
    h(
      "div",
      { ...attrs, style: { color: "var(--adapttable-ant-design-vue-danger)" } },
      text
    ),
  Panel: managedOverlayPanel((control) =>
    h(AntdColumnMenuPanel, {
      control,
      initialFocus: 'input[data-adapttable-part="views-input"]',
    })
  ),
};
export function antdSavedViewsPanelSlots(
  names: () => DataTableClassNames
): SavedViewsPanelSlots {
  return savedViewsPanelSlots(names, {
    surface: (attrs, children) => h(AntdCard, { attrs }, { default: children }),
    button: ({ key, text, name, disabled, attrs, children }) =>
      withAntdHint({ key, text, name, disabled }, (hint) =>
        antdButton({ ...hint, type: "button", ...attrs }, children)
      ),
    badge: ({ part, label }) =>
      h(Tag, { "data-adapttable-part": part }, { default: () => label }),
    input: ({ attrs, value, onChange, inputRef }) =>
      h(AntdInput, { ...attrs, inputRef, value, onChange }),
  });
}

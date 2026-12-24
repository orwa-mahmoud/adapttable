import {
  ColumnGroupToggleChrome,
  type TableChromeSlots,
  sortGlyph,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { naiveCard } from "../renderers/mobile";
import { naiveButton } from "./button";
import { naiveCheckbox } from "./checkbox";
import { naiveTooltip } from "./tooltip";

/** Required table controls are Naive components; structure remains in Chrome. */
export function naiveTableControls<TRow>(): Pick<
  TableChromeSlots<TRow>,
  | "SortButton"
  | "SelectionCheckbox"
  | "ColumnGroupToggle"
  | "ResizeHandle"
  | "TreeToggle"
  | "RowDetailToggle"
  | "Card"
> {
  const icon = (expanded: boolean) =>
    h("span", { "aria-hidden": "true" }, expanded ? "−" : "+");
  return {
    SortButton: ({ attrs, content, context }) =>
      naiveButton(attrs, [content, sortGlyph(context.sortDir)], { text: true }),
    SelectionCheckbox: naiveCheckbox,
    Card: naiveCard<TRow>,
    ColumnGroupToggle: (props) =>
      ColumnGroupToggleChrome({
        ...props,
        slots: {
          Button: ({ label, expanded, className, onClick }) =>
            naiveTooltip(label, () =>
              naiveButton(
                {
                  "data-adapttable-part": "column-group-toggle",
                  "aria-expanded": expanded,
                  "aria-label": label,
                  class: className,
                  onClick,
                },
                icon(expanded)
              )
            ),
        },
      }),
    ResizeHandle: ({ attrs }) =>
      naiveButton(attrs, null, { tag: "span", text: true }),
    TreeToggle: ({ attrs, expanded, loading }) =>
      naiveButton(
        attrs,
        loading ? h("span", { "aria-hidden": "true" }, "…") : icon(expanded)
      ),
    RowDetailToggle: ({ attrs, expanded }) =>
      naiveButton(attrs, icon(expanded)),
  };
}

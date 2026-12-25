import { sortGlyph, type TableChromeSlots } from "@adapttable/vue/adapter";
import { h } from "vue";

import { naiveButton } from "./button";
import { naiveCheckbox } from "./checkbox";

/** The sign of a control that opens and closes. */
export const disclosureIcon = (expanded: boolean) =>
  h("span", { "aria-hidden": "true" }, expanded ? "−" : "+");

/** Required table controls are Naive components; structure remains in Chrome. */
export function naiveTableControls<TRow>(): Pick<
  TableChromeSlots<TRow>,
  | "SortButton"
  | "SelectionCheckbox"
  | "ResizeHandle"
  | "TreeToggle"
  | "RowDetailToggle"
> {
  return {
    SortButton: ({ attrs, content, context }) =>
      naiveButton(attrs, [content, sortGlyph(context.sortDir)], { text: true }),
    SelectionCheckbox: naiveCheckbox,
    ResizeHandle: ({ attrs }) =>
      naiveButton(attrs, null, { tag: "span", text: true }),
    TreeToggle: ({ attrs, expanded, loading }) =>
      naiveButton(
        attrs,
        loading
          ? h("span", { "aria-hidden": "true" }, "…")
          : disclosureIcon(expanded)
      ),
    RowDetailToggle: ({ attrs, expanded }) =>
      naiveButton(attrs, disclosureIcon(expanded)),
  };
}

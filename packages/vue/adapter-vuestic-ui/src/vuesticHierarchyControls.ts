import type { ColumnGroupToggleProps } from "@adapttable/vue";
import {
  ColumnGroupToggleChrome,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuesticButton } from "./controls/button";
import { withVuesticHint } from "./controls/hint";

const indicator = (expanded: boolean) =>
  h("span", { "aria-hidden": "true" }, expanded ? "−" : "+");
export function vuesticColumnGroupToggle(props: ColumnGroupToggleProps) {
  return ColumnGroupToggleChrome({
    ...props,
    slots: {
      Button: ({ label, expanded, className, onClick }) =>
        withVuesticHint({ text: label, name: label }, (hint) =>
          vuesticButton(
            {
              ...hint,
              "data-adapttable-part": "column-group-toggle",
              "aria-expanded": expanded,
              "aria-label": label,
              class: className,
              onClick,
            },
            indicator(expanded)
          )
        ),
    },
  });
}
export function vuesticHierarchyControls<TRow>(): Pick<
  TableChromeSlots<TRow>,
  "TreeToggle" | "RowDetailToggle"
> {
  return {
    TreeToggle: ({ attrs, expanded, loading }) =>
      vuesticButton(
        attrs,
        loading
          ? h("span", { "aria-hidden": "true" }, "…")
          : indicator(expanded)
      ),
    RowDetailToggle: ({ attrs, expanded }) =>
      vuesticButton(attrs, indicator(expanded)),
  };
}

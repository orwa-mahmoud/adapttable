import type { ColumnGroupToggleProps } from "@adapttable/vue";
import {
  ColumnGroupToggleChrome,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { elementButton } from "./controls/button";
import { withElementHint } from "./controls/hint";

const indicator = (expanded: boolean) =>
  h("span", { "aria-hidden": "true" }, expanded ? "−" : "+");
export function elementColumnGroupToggle(props: ColumnGroupToggleProps) {
  return ColumnGroupToggleChrome({
    ...props,
    slots: {
      Button: ({ label, expanded, className, onClick }) =>
        withElementHint({ text: label, name: label }, (hint) =>
          elementButton(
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
export function elementHierarchyControls<TRow>(): Pick<
  TableChromeSlots<TRow>,
  "TreeToggle" | "RowDetailToggle"
> {
  return {
    TreeToggle: ({ attrs, expanded, loading }) =>
      elementButton(
        attrs,
        loading
          ? h("span", { "aria-hidden": "true" }, "…")
          : indicator(expanded)
      ),
    RowDetailToggle: ({ attrs, expanded }) =>
      elementButton(attrs, indicator(expanded)),
  };
}

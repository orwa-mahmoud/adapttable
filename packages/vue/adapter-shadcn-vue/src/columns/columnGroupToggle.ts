import type { ColumnGroupToggleProps } from "@adapttable/vue";
import { ColumnGroupToggleChrome } from "@adapttable/vue/adapter";

import { withShadcnHint } from "../lib/hint";
import { chevron, shadcnAction } from "../tableControls";

/** The button that opens and closes a column group, with its hint. */
export function shadcnColumnGroupToggle(props: ColumnGroupToggleProps) {
  return ColumnGroupToggleChrome({
    ...props,
    slots: {
      Button: ({ label, expanded, className, onClick }) =>
        withShadcnHint({ text: label, name: label }, (hint) =>
          shadcnAction(
            {
              ...hint,
              variant: "ghost",
              size: "icon-sm",
              class: className,
              "data-adapttable-part": "column-group-toggle",
              "aria-label": label,
              "aria-expanded": expanded,
              onClick,
            },
            chevron(expanded)
          )
        ),
    },
  });
}

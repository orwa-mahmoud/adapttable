import type { ColumnGroupToggleProps } from "@adapttable/vue";
import { ColumnGroupToggleChrome } from "@adapttable/vue/adapter";

import { vuetifyButton } from "../controls";
import { withVuetifyHint } from "../controls/hint";
import { expandIcon } from "../tableControls";

/** The button that opens and closes a column group, with its hint. */
export function vuetifyColumnGroupToggle(props: ColumnGroupToggleProps) {
  return ColumnGroupToggleChrome({
    ...props,
    slots: {
      Button: ({ label, expanded, className, onClick }) =>
        withVuetifyHint({ text: label, name: label }, (hint) =>
          vuetifyButton(
            {
              ...hint,
              type: "button",
              "data-adapttable-part": "column-group-toggle",
              "aria-label": label,
              "aria-expanded": expanded,
              class: className,
              onClick,
            },
            expandIcon(expanded)
          )
        ),
    },
  });
}

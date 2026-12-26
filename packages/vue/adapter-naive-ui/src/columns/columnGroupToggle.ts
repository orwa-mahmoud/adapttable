import type { ColumnGroupToggleProps } from "@adapttable/vue";
import { ColumnGroupToggleChrome } from "@adapttable/vue/adapter";

import { naiveButton } from "../controls/button";
import { disclosureIcon } from "../controls/table";
import { naiveTooltip } from "../controls/tooltip";

/** The button that opens and closes a column group, with its hint. */
export function naiveColumnGroupToggle(props: ColumnGroupToggleProps) {
  return ColumnGroupToggleChrome({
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
            disclosureIcon(expanded)
          )
        ),
    },
  });
}

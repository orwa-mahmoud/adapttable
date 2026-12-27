import type { ColumnGroupToggleProps } from "@adapttable/vue";
import { ColumnGroupToggleChrome } from "@adapttable/vue/adapter";

import { disclosureButton } from "../controls/disclosure";
import { withNuxtHint } from "../controls/hint";

/** The button that opens and closes a column group, with its hint. */
export function nuxtColumnGroupToggle(props: ColumnGroupToggleProps) {
  return ColumnGroupToggleChrome({
    ...props,
    slots: {
      Button: ({ label, expanded, className, onClick }) => {
        const own = {
          "data-adapttable-part": "column-group-toggle",
          "aria-expanded": expanded,
          "aria-label": label,
          class: className,
          onClick,
        };
        return withNuxtHint({ text: label, name: label }, (hint) =>
          disclosureButton({ ...hint, ...own }, expanded)
        );
      },
    },
  });
}

import type { ColumnGroupToggleProps } from "@adapttable/vue";
import { ColumnGroupToggleChrome } from "@adapttable/vue/adapter";
import { h } from "vue";

import { quasarHint } from "../controls/hint";
import QuasarButton from "../controls/QuasarButton.vue";
import { disclosureGlyph } from "../table/controls";

/** The button that opens and closes a column group, with its hint. */
export function quasarColumnGroupToggle(props: ColumnGroupToggleProps) {
  return ColumnGroupToggleChrome({
    ...props,
    slots: {
      Button: ({ label, expanded, className, onClick }) => {
        const hint = quasarHint({ text: label, name: label });
        return h(
          QuasarButton,
          {
            attrs: {
              ...hint.attrs,
              "data-adapttable-part": "column-group-toggle",
              "aria-label": label,
              "aria-expanded": expanded,
              class: className,
              onClick,
            },
          },
          { default: () => [disclosureGlyph(expanded), hint.tooltip] }
        );
      },
    },
  });
}

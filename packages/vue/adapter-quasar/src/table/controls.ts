import { sortGlyph, type TableChromeSlots } from "@adapttable/vue/adapter";
import { QSpinner } from "quasar";
import { h } from "vue";

import QuasarButton from "../controls/QuasarButton.vue";
import QuasarCheckbox from "../controls/QuasarCheckbox.vue";
import { part } from "./parts";

/** The sign of a control that opens and closes. */
export const disclosureGlyph = (expanded: boolean) =>
  h("span", { "aria-hidden": "true" }, expanded ? "−" : "+");

export function quasarTableControls<TRow>(): Pick<
  TableChromeSlots<TRow>,
  | "SortButton"
  | "SelectionCheckbox"
  | "TreeToggle"
  | "RowDetailToggle"
  | "ResizeHandle"
> {
  return {
    SortButton: ({ attrs, content, context }) =>
      h(
        QuasarButton,
        { attrs },
        { default: () => [content, sortGlyph(context.sortDir)] }
      ),
    SelectionCheckbox: (control) =>
      h(QuasarCheckbox, {
        control: { ...control, onChange: control.onToggle },
      }),
    TreeToggle: ({ attrs, expanded, loading }) =>
      h(
        QuasarButton,
        { attrs },
        {
          default: () =>
            loading
              ? h(QSpinner, { size: "1em", "aria-hidden": "true" })
              : disclosureGlyph(expanded),
        }
      ),
    RowDetailToggle: ({ attrs, expanded }) =>
      h(QuasarButton, { attrs }, { default: () => disclosureGlyph(expanded) }),
    ResizeHandle: ({ attrs }) =>
      part("separator", { ...attrs, vertical: true }),
  };
}

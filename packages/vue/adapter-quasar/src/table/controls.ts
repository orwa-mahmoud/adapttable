import {
  ColumnGroupToggleChrome,
  type TableChromeSlots,
  sortGlyph,
} from "@adapttable/vue/adapter";
import { QSpinner } from "quasar";
import { h } from "vue";

import { quasarHint } from "../controls/hint";
import QuasarButton from "../controls/QuasarButton.vue";
import QuasarCheckbox from "../controls/QuasarCheckbox.vue";
import { quasarCard } from "./mobile";
import { part } from "./parts";

export function quasarTableControls<TRow>(): Pick<
  TableChromeSlots<TRow>,
  | "SortButton"
  | "SelectionCheckbox"
  | "ColumnGroupToggle"
  | "TreeToggle"
  | "RowDetailToggle"
  | "ResizeHandle"
  | "Card"
> {
  const glyph = (expanded: boolean) =>
    h("span", { "aria-hidden": "true" }, expanded ? "−" : "+");
  return {
    Card: quasarCard<TRow>,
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
    ColumnGroupToggle: (props) =>
      ColumnGroupToggleChrome({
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
              { default: () => [glyph(expanded), hint.tooltip] }
            );
          },
        },
      }),
    TreeToggle: ({ attrs, expanded, loading }) =>
      h(
        QuasarButton,
        { attrs },
        {
          default: () =>
            loading
              ? h(QSpinner, { size: "1em", "aria-hidden": "true" })
              : glyph(expanded),
        }
      ),
    RowDetailToggle: ({ attrs, expanded }) =>
      h(QuasarButton, { attrs }, { default: () => glyph(expanded) }),
    ResizeHandle: ({ attrs }) =>
      part("separator", { ...attrs, vertical: true }),
  };
}

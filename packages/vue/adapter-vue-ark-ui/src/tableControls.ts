import type { Attrs, ColumnGroupToggleProps } from "@adapttable/vue";
import {
  ColumnGroupToggleChrome,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { ark } from "@ark-ui/vue/factory";
import { h } from "vue";

import { arkButton } from "./controls/basic";
import { arkTarget } from "./controls/target";

const glyph = (expanded: boolean) =>
  h("span", { "aria-hidden": true }, expanded ? "−" : "+");

export function arkColumnGroupToggle(props: ColumnGroupToggleProps) {
  return ColumnGroupToggleChrome({
    ...props,
    slots: {
      Button: ({ label, expanded, className, onClick }) =>
        arkButton(
          {
            "data-adapttable-part": "column-group-toggle",
            "aria-expanded": expanded,
            "aria-label": label,
            title: label,
            class: className,
            onClick,
          },
          glyph(expanded)
        ),
    },
  });
}

export function arkHierarchyControls<TRow>(): Pick<
  TableChromeSlots<TRow>,
  "TreeToggle" | "RowDetailToggle"
> {
  return {
    TreeToggle: ({ attrs, expanded, loading }) =>
      arkButton(
        attrs,
        loading ? h("span", { "aria-hidden": true }, "…") : glyph(expanded)
      ),
    RowDetailToggle: ({ attrs, expanded }) => arkButton(attrs, glyph(expanded)),
  };
}

/** The binding owns column resizing; the handle is an Ark element that carries its handlers. */
export function arkResizeHandle({ attrs }: { readonly attrs: Attrs }) {
  return arkTarget(ark.span, {
    ...attrs,
    class: ["adapttable-ark-ui-resize-handle", attrs.class],
  });
}

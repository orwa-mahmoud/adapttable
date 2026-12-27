import type { TableChromeSlots } from "@adapttable/vue/adapter";
import { Fragment, h } from "vue";
import { VDivider } from "vuetify/components/VDivider";
import { VIcon } from "vuetify/components/VIcon";
import { VProgressCircular } from "vuetify/components/VProgressCircular";

import { vuetifyButton } from "./controls";
import { VuetifySurface } from "./table/VuetifySurface";

/** The sign of a control that opens and closes. */
export function expandIcon(expanded: boolean) {
  return h(VIcon, {
    icon: [expanded ? "M5 11h14v2H5z" : "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"],
    size: 18,
    "aria-hidden": "true",
  });
}

/** All actions and attributes come from the binding's table Chrome. */
export function vuetifyTableControls<TRow>(): Pick<
  TableChromeSlots<TRow>,
  "SortButton" | "TreeToggle" | "RowDetailToggle" | "ResizeHandle"
> {
  return {
    SortButton: ({ attrs, content, context }) =>
      vuetifyButton(
        attrs,
        h(Fragment, [
          content,
          h(VIcon, {
            icon: context.sortDir === "desc" ? "$sortDesc" : "$sortAsc",
            size: 16,
            "aria-hidden": "true",
            // At rest an arrow would read as a sorted column. As in Vuetify's
            // own table, it shows once the title is pointed at or focused.
            class: context.sortDir ? undefined : "adapttable-vuetify-sort-hint",
          }),
        ])
      ),
    ResizeHandle: ({ attrs }) =>
      h(VuetifySurface, {
        component: VDivider,
        attrs: {
          ...attrs,
          vertical: true,
          class: ["adapttable-vuetify-resize-handle", attrs.class],
        },
      }),
    TreeToggle: ({ attrs, expanded, loading }) =>
      vuetifyButton(
        attrs,
        loading
          ? h(VProgressCircular, {
              indeterminate: true,
              size: 18,
              width: 2,
              "aria-hidden": "true",
            })
          : expandIcon(expanded)
      ),
    RowDetailToggle: ({ attrs, expanded }) =>
      vuetifyButton(attrs, expandIcon(expanded)),
  };
}

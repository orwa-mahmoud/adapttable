import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  mergeVueAttrs,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";
import { VaAlert, VaProgressCircle } from "vuestic-ui";

import { vuesticButton } from "./controls/button";
import VuesticSelect from "./controls/VuesticSelect.vue";
import { VuesticDesktopTable } from "./presentation/VuesticDesktopTable";
import { VuesticLoadingState } from "./VuesticLoadingState";

/** Kit-owned renderers over the binding's optional outer assembly. */
export function vuesticSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    ...pagerControls,
    Loading: (props) => h(VuesticLoadingState, props),
    Desktop: (props) => h(VuesticDesktopTable<TRow>, { ...props, controls }),
    controls,
    Error: ({ attrs, title, message, detail, retry }) =>
      h("div", attrs, [
        h(
          VaAlert,
          { modelValue: true, color: "danger", title },
          {
            default: () => [
              message,
              detail
                ? h(
                    "small",
                    { class: "adapttable-vuestic-ui-error-detail" },
                    detail
                  )
                : null,
              retry
                ? h("div", { class: "adapttable-vuestic-ui-error-retry" }, [
                    vuesticButton(
                      { ...retry.attrs, tone: "alert" },
                      retry.label
                    ),
                  ])
                : null,
            ],
          }
        ),
      ]),
    Refreshing: ({ attrs, label }) =>
      h(
        "div",
        mergeVueAttrs(attrs, { class: "adapttable-vuestic-ui-refreshing" }),
        [
          h(VaProgressCircle, {
            indeterminate: true,
            size: 16,
            thickness: 0.2,
            "aria-hidden": "true",
          }),
          label,
        ]
      ),
  };
}

/**
 * The select and button the paged footer draws with, shared by the table's
 * own footer and {@link PaginationFooter}.
 *
 * @public
 */
export const pagerControls: PaginationFooterControls = {
  Select: ({ attrs, value, options, onChange }) =>
    h(VuesticSelect, { ...attrs, value, options, onChange }),
  Button: ({ attrs, content }) => vuesticButton(attrs, content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

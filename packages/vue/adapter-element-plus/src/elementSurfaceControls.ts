import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  mergeVueAttrs,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { ElAlert, ElEmpty, ElIcon } from "element-plus";
import { h } from "vue";

import { elementButton } from "./controls/button";
import ElementSelect from "./controls/ElementSelect.vue";
import { ElementLoadingState } from "./ElementLoadingState";
import { ElementDesktopTable } from "./presentation/ElementDesktopTable";

/** Kit-owned renderers over the binding's optional outer assembly. */
export function elementSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    ...pagerControls,
    Loading: (props) => h(ElementLoadingState, props),
    Desktop: (props) => h(ElementDesktopTable<TRow>, { ...props, controls }),
    controls,
    Empty: ({ attrs, message, clear }) =>
      h("div", attrs, [
        h(
          ElEmpty,
          { description: message, imageSize: 64 },
          clear
            ? { default: () => elementButton(clear.attrs, clear.label) }
            : undefined
        ),
      ]),
    // Element Plus's alert has no action slot: the retry button follows it.
    Error: ({ attrs, title, message, detail, retry }) =>
      h("div", attrs, [
        h(
          ElAlert,
          { type: "error", title, showIcon: true, closable: false },
          () => [
            message,
            detail
              ? h(
                  "small",
                  { class: "adapttable-element-plus-error-detail" },
                  detail
                )
              : null,
          ]
        ),
        retry ? elementButton(retry.attrs, retry.label) : null,
      ]),
    // Element Plus's own spinning icon, as its loading button draws it.
    Refreshing: ({ attrs, label }) =>
      h(
        "div",
        mergeVueAttrs(attrs, { class: "adapttable-element-plus-refreshing" }),
        [
          h(
            ElIcon,
            { "aria-hidden": "true", class: "is-loading" },
            {
              default: () =>
                h(
                  "svg",
                  {
                    viewBox: "0 0 24 24",
                    fill: "none",
                    stroke: "currentColor",
                    "stroke-width": "2",
                    "stroke-linecap": "round",
                  },
                  [h("path", { d: "M21 12a9 9 0 1 1-9-9" })]
                ),
            }
          ),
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
    h(ElementSelect, { ...attrs, value, options, onChange }),
  Button: ({ attrs, content }) => elementButton(attrs, content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

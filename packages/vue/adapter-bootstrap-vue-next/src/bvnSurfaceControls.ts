import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  mergeVueAttrs,
  MobileCardsChrome,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import {
  BAlert,
  BInputGroup,
  BInputGroupText,
  BSpinner,
} from "bootstrap-vue-next";
import { h } from "vue";

import { BvnLoadingState } from "./BvnLoadingState";
import { bvnButton } from "./controls/button";
import BvnInput from "./controls/BvnInput.vue";
import BvnSelect from "./controls/BvnSelect.vue";
import { bvnIcon } from "./controls/icon";
import { BvnDesktopTable } from "./presentation/BvnDesktopTable";

/** Kit-owned renderers over the binding's optional outer assembly. */
export function bvnSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    Search: ({ attrs, label, value, onChange, classNames }) => {
      const inputAttrs = Object.fromEntries(
        Object.entries(attrs).filter(
          ([key]) => !["value", "type", "onInput"].includes(key)
        )
      );
      return h(
        "div",
        {
          "data-adapttable-part": "search-field",
          class: classNames.searchWrapper,
        },
        h(
          BInputGroup,
          { size: "sm" },
          {
            // BootstrapVue Next's own input group holds the icon before the field.
            prepend: () =>
              h(
                BInputGroupText,
                { tag: "span" },
                {
                  default: () =>
                    bvnIcon(
                      {
                        "aria-hidden": "true",
                        "data-adapttable-part": "search-icon",
                        class: classNames.searchIcon,
                      },
                      h(
                        "svg",
                        {
                          viewBox: "0 0 24 24",
                          width: "1em",
                          height: "1em",
                          fill: "none",
                          stroke: "currentColor",
                        },
                        [
                          h("circle", { cx: 10, cy: 10, r: 6 }),
                          h("path", { d: "m15 15 5 5" }),
                        ]
                      )
                    ),
                }
              ),
            default: () =>
              h(BvnInput, {
                ...inputAttrs,
                type: "search",
                value,
                "aria-label": label,
                onChange,
              }),
          }
        )
      );
    },
    ...pagerControls,
    Loading: (props) => h(BvnLoadingState, props),
    Desktop: (props) => h(BvnDesktopTable<TRow>, { ...props, controls }),
    Mobile: (props) =>
      h(MobileCardsChrome<TRow>, { ...props, slots: controls }),
    Error: ({ attrs, title, message, retry }) =>
      h("div", attrs, [
        h(
          BAlert,
          { modelValue: true, variant: "danger", title },
          {
            default: () => [
              message,
              retry
                ? h("div", { class: "mt-2" }, [
                    bvnButton(retry.attrs, retry.label),
                  ])
                : null,
            ],
          }
        ),
      ]),
    Refreshing: ({ attrs, label }) =>
      h(
        "div",
        mergeVueAttrs(attrs, {
          class: "adapttable-bootstrap-vue-next-refreshing",
        }),
        [h(BSpinner, { small: true, "aria-hidden": "true" }), label]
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
    h(BvnSelect, { ...attrs, value, options, onChange }),
  Button: ({ attrs, content }) => bvnButton(attrs, content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

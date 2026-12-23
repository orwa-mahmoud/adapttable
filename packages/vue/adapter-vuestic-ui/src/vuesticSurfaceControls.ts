import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  mergeVueAttrs,
  MobileCardsChrome,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";
import { VaAlert, VaProgressCircle } from "vuestic-ui";

import { vuesticButton } from "./controls/button";
import { vuesticIcon } from "./controls/icon";
import VuesticInput from "./controls/VuesticInput.vue";
import VuesticSelect from "./controls/VuesticSelect.vue";
import { VuesticDesktopTable } from "./presentation/VuesticDesktopTable";
import { VuesticLoadingState } from "./VuesticLoadingState";

/** Kit-owned renderers over the binding's optional outer assembly. */
export function vuesticSurfaceControls<TRow>(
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
          VuesticInput,
          {
            ...inputAttrs,
            type: "search",
            value,
            "aria-label": label,
            onChange,
          },
          {
            // Vuestic UI's own slot places the icon inside the field.
            prependInner: () =>
              vuesticIcon(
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
                    // `va-icon` fills the drawings inside it.
                    style: { fill: "none" },
                    stroke: "currentColor",
                    "stroke-width": 2,
                  },
                  [
                    h("circle", { cx: 10, cy: 10, r: 6 }),
                    h("path", { d: "m15 15 5 5" }),
                  ]
                )
              ),
          }
        )
      );
    },
    ...pagerControls,
    Loading: (props) => h(VuesticLoadingState, props),
    Desktop: (props) => h(VuesticDesktopTable<TRow>, { ...props, controls }),
    Mobile: (props) =>
      h(MobileCardsChrome<TRow>, { ...props, slots: controls }),
    Error: ({ attrs, title, message, retry }) =>
      h("div", attrs, [
        h(
          VaAlert,
          { modelValue: true, color: "danger", title },
          {
            default: () => [
              message,
              retry
                ? h("div", { class: "adapttable-vuestic-ui-error-retry" }, [
                    vuesticButton(retry.attrs, retry.label),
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

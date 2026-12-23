import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuesticButton } from "./controls/button";
import { vuesticIcon } from "./controls/icon";
import VuesticInput from "./controls/VuesticInput.vue";
import VuesticSelect from "./controls/VuesticSelect.vue";
import { VuesticDesktopTable } from "./presentation/VuesticDesktopTable";
import { VuesticMobileCards } from "./presentation/VuesticMobileCards";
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
        )
      );
    },
    ...pagerControls,
    Loading: (props) => h(VuesticLoadingState, props),
    Desktop: (props) => h(VuesticDesktopTable<TRow>, { ...props, controls }),
    Mobile: (props) => h(VuesticMobileCards<TRow>, { ...props, controls }),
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

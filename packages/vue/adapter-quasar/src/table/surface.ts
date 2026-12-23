import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { QIcon } from "quasar";
import { h } from "vue";

import QuasarButton from "../controls/QuasarButton.vue";
import QuasarInput from "../controls/QuasarInput.vue";
import QuasarSelect from "../controls/QuasarSelect.vue";
import { QuasarDesktop } from "./desktop";
import { quasarLoading } from "./loading";
import { QuasarMobile } from "./mobile";
import { QuasarEmpty, QuasarError, QuasarRefreshing } from "./states";

/** Optional ready-to-assemble surface; consumers can use the headless binding alone. */
export function quasarSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    Search: ({ attrs, label, value, onChange, classNames }) =>
      h(
        "div",
        {
          "data-adapttable-part": "search-field",
          class: classNames.searchWrapper,
        },
        h(
          QuasarInput,
          {
            control: {
              attrs: Object.fromEntries(
                Object.entries(attrs).filter(([key]) => key !== "onInput")
              ),
              label,
              value,
              type: "search",
              onChange,
            },
          },
          {
            // The field's own prepend sizes and colours the icon.
            prepend: () =>
              h(
                QIcon,
                {
                  "aria-hidden": "true",
                  "data-adapttable-part": "search-icon",
                  class: classNames.searchIcon,
                },
                {
                  default: () =>
                    h(
                      "svg",
                      {
                        viewBox: "0 0 24 24",
                        fill: "none",
                        stroke: "currentColor",
                        "stroke-width": 2,
                        "stroke-linecap": "round",
                      },
                      [
                        h("circle", { cx: 10, cy: 10, r: 6 }),
                        h("path", { d: "m15 15 5 5" }),
                      ]
                    ),
                }
              ),
          }
        )
      ),
    ...pagerControls,
    Loading: quasarLoading,
    Empty: QuasarEmpty,
    Error: QuasarError,
    Refreshing: QuasarRefreshing,
    Desktop: (props) => QuasarDesktop({ ...props, slots: controls }),
    Mobile: (props) => QuasarMobile({ ...props, slots: controls }),
  };
}

/**
 * The select and button the paged footer draws with, shared by the table's
 * own footer and {@link PaginationFooter}.
 *
 * @public
 */
export const pagerControls: PaginationFooterControls = {
  Select: (control) => h(QuasarSelect, { control }),
  Button: ({ attrs, content }) =>
    h(QuasarButton, { attrs }, { default: () => content }),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

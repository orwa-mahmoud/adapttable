import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  DesktopTableChrome,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { Search } from "@lucide/vue";
import { h } from "vue";

import { shadcnInput, shadcnSelect } from "./controls";
import { ShadcnLoadingState } from "./LoadingState";
import { ShadcnMobileCards } from "./MobileCards";
import { ShadcnEmpty, ShadcnError, ShadcnRefreshing } from "./states";
import { shadcnAction } from "./tableControls";

export function shadcnSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    Search: ({ attrs, label, value, onChange, classNames }) =>
      h(
        "div",
        {
          class: classNames.searchWrapper,
          "data-adapttable-part": "search-field",
        },
        [
          h(Search, {
            class: classNames.searchIcon,
            "aria-hidden": true,
            "data-adapttable-part": "search-icon",
          }),
          shadcnInput({
            attrs: {
              ...Object.fromEntries(
                Object.entries(attrs).filter(
                  ([key]) => !["value", "onInput", "type"].includes(key)
                )
              ),
              type: "search",
              "aria-label": label,
            },
            value,
            onChange,
          }),
        ]
      ),
    ...pagerControls,
    Loading: (props) => h(ShadcnLoadingState, props),
    Empty: ShadcnEmpty,
    Error: ShadcnError,
    Refreshing: ShadcnRefreshing,
    Desktop: ({ model, classNames }) =>
      DesktopTableChrome({ model, slots: controls, classNames }),
    Mobile: (props) => h(ShadcnMobileCards<TRow>, { ...props, controls }),
  };
}

/**
 * The select and button the paged footer draws with, shared by the table's
 * own footer and {@link PaginationFooter}.
 *
 * @public
 */
export const pagerControls: PaginationFooterControls = {
  Select: shadcnSelect,
  Button: ({ attrs, content }) => shadcnAction(attrs, content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

import type { TableDensity } from "@adapttable/vue";
import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { NIcon } from "naive-ui";
import { h } from "vue";

import { naiveClassNames } from "./classNames";
import { naiveButton } from "./controls/button";
import { naiveInput } from "./controls/input";
import { naiveSelect } from "./controls/select";
import { naiveLoadingState } from "./NaiveLoadingState";
import { NaiveDesktopTable } from "./renderers/desktop";
import { NaiveMobileCards } from "./renderers/mobile";
import { NaiveEmpty, NaiveError, NaiveRefreshing } from "./renderers/states";

/** This optional outer layout accepts the same kit renderers exposed for headless use. */
export function naiveSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>,
  density: TableDensity
): DataTableSurfaceSlots<TRow> {
  return {
    Search: ({ attrs, value, onChange, classNames: names }) =>
      h(
        "div",
        { class: names.searchWrapper, "data-adapttable-part": "search-field" },
        [
          naiveInput({
            attrs,
            value,
            onChange,
            prefix: () =>
              h(
                NIcon,
                { "aria-hidden": "true" },
                {
                  default: () =>
                    h(
                      "svg",
                      {
                        "data-adapttable-part": "search-icon",
                        class: names.searchIcon,
                        viewBox: "0 0 24 24",
                        focusable: "false",
                        fill: "none",
                        stroke: "currentColor",
                      },
                      [
                        h("circle", { cx: 10, cy: 10, r: 6 }),
                        h("path", { d: "m15 15 5 5" }),
                      ]
                    ),
                }
              ),
          }),
        ]
      ),
    ...pagerControls,
    Loading: naiveLoadingState,
    Empty: NaiveEmpty,
    Error: NaiveError,
    Refreshing: NaiveRefreshing,
    Desktop: ({ model, classNames }) =>
      h(NaiveDesktopTable<TRow>, {
        model,
        controls,
        classNames: naiveClassNames(classNames),
        density,
      }),
    Mobile: ({ model, classNames }) =>
      h(NaiveMobileCards<TRow>, {
        model,
        controls,
        classNames: naiveClassNames(classNames),
      }),
  };
}

/**
 * The select and button the paged footer draws with, shared by the table's
 * own footer and {@link PaginationFooter}.
 *
 * @public
 */
export const pagerControls: PaginationFooterControls = {
  Select: naiveSelect,
  Button: ({ attrs, content }) => naiveButton(attrs, content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

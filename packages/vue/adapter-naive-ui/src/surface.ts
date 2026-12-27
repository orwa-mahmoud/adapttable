import type { TableDensity } from "@adapttable/vue";
import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { naiveClassNames } from "./classNames";
import { naiveButton } from "./controls/button";
import { naiveSelect } from "./controls/select";
import { naiveLoadingState } from "./NaiveLoadingState";
import { NaiveDesktopTable } from "./renderers/desktop";
import { NaiveEmpty, NaiveError, NaiveRefreshing } from "./renderers/states";

/** This optional outer layout accepts the same kit renderers exposed for headless use. */
export function naiveSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>,
  density: TableDensity
): DataTableSurfaceSlots<TRow> {
  return {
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
    controls,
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

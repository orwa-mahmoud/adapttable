import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import NuxtButton from "./controls/NuxtButton.vue";
import NuxtSelect from "./controls/NuxtSelect.vue";
import { nuxtLoading } from "./table/loading";
import { NuxtDesktopTable } from "./table/renderers";
import { NuxtEmpty, NuxtError, NuxtRefreshing } from "./table/states";

export function nuxtSurface<TRow>(
  table: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    ...pagerControls,
    Loading: nuxtLoading,
    Empty: NuxtEmpty,
    Error: NuxtError,
    Refreshing: NuxtRefreshing,
    Desktop: (props) => h(NuxtDesktopTable<TRow>, { ...props, slots: table }),
    controls: table,
  };
}

/**
 * The select and button the paged footer draws with, shared by the table's
 * own footer and {@link PaginationFooter}.
 *
 * @public
 */
export const pagerControls: PaginationFooterControls = {
  Select: (control) => h(NuxtSelect, { control }),
  Button: ({ attrs, content }) => h(NuxtButton, { attrs }, () => content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

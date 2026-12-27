import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  DesktopTableChrome,
  type PaginationFooterControls,
  skeletonLoading,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { rekaButton } from "./controls/basic";
import { rekaSelect } from "./controls/select";

/** Reka has no table/card widget: semantic Chrome renders both kit-owned fills. */
export function rekaSurfaceControls<TRow>(
  table: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    ...pagerControls,
    Loading: (props) =>
      skeletonLoading(props, "at-reka-skeleton", "at-reka-loading-line"),
    Desktop: (props) => h(DesktopTableChrome<TRow>, { ...props, slots: table }),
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
  Select: rekaSelect,
  Button: ({ attrs, content }) => rekaButton(attrs, content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

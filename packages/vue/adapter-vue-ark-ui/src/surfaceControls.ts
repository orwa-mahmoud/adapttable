import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  DesktopTableChrome,
  type PaginationFooterControls,
  skeletonLoading,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { arkButton } from "./controls/basic";
import { arkSelect } from "./controls/select";

/** Ark UI has no table or card part: semantic Chrome renders both with the kit's controls. */
export function arkSurfaceControls<TRow>(
  table: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    ...pagerControls,
    Loading: (props) =>
      skeletonLoading(
        props,
        "adapttable-ark-ui-skeleton",
        "adapttable-ark-ui-loading-line"
      ),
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
  Select: arkSelect,
  Button: ({ attrs, content }) => arkButton(attrs, content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

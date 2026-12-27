import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  DesktopTableChrome,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { shadcnSelect } from "./controls";
import { ShadcnLoadingState } from "./LoadingState";
import { ShadcnEmpty, ShadcnError, ShadcnRefreshing } from "./states";
import { shadcnAction } from "./tableControls";

export function shadcnSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    ...pagerControls,
    Loading: (props) => h(ShadcnLoadingState, props),
    Empty: ShadcnEmpty,
    Error: ShadcnError,
    Refreshing: ShadcnRefreshing,
    Desktop: ({ model, classNames }) =>
      DesktopTableChrome({ model, slots: controls, classNames }),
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

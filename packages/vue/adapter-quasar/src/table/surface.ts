import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import QuasarButton from "../controls/QuasarButton.vue";
import QuasarSelect from "../controls/QuasarSelect.vue";
import { QuasarDesktop } from "./desktop";
import { quasarLoading } from "./loading";
import { QuasarEmpty, QuasarError, QuasarRefreshing } from "./states";

/** Optional ready-to-assemble surface; consumers can use the headless binding alone. */
export function quasarSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    ...pagerControls,
    Loading: quasarLoading,
    Empty: QuasarEmpty,
    Error: QuasarError,
    Refreshing: QuasarRefreshing,
    Desktop: (props) => QuasarDesktop({ ...props, slots: controls }),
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

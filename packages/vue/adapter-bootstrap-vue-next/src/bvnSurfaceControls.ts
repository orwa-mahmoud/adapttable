import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  mergeVueAttrs,
  type PaginationFooterControls,
  statesOnDemand,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { BSpinner } from "bootstrap-vue-next";
import { h } from "vue";

import { BvnLoadingState } from "./BvnLoadingState";
import { bvnButton } from "./controls/button";
import BvnSelect from "./controls/BvnSelect.vue";
import { BvnDesktopTable } from "./presentation/BvnDesktopTable";

/** BootstrapVue Next's alert, loaded with the first failed load. */
const states = /* @__PURE__ */ statesOnDemand(
  () => import("./bvnStates").then((part) => part.bvnStates),
  ({ attrs, content }) => bvnButton(attrs, content)
);

/** Kit-owned renderers over the binding's optional outer assembly. */
export function bvnSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    ...pagerControls,
    Loading: (props) => h(BvnLoadingState, props),
    Desktop: (props) => h(BvnDesktopTable<TRow>, { ...props, controls }),
    controls,
    Error: states.Error,
    Refreshing: ({ attrs, label }) =>
      h(
        "div",
        mergeVueAttrs(attrs, {
          class: "adapttable-bootstrap-vue-next-refreshing",
        }),
        [h(BSpinner, { small: true, "aria-hidden": "true" }), label]
      ),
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
    h(BvnSelect, { ...attrs, value, options, onChange }),
  Button: ({ attrs, content }) => bvnButton(attrs, content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

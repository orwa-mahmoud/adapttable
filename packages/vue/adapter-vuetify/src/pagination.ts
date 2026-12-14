/** Vuetify's pager controls, and the pager as a component the app places. */
import {
  createPaginationFooter,
  type PaginationFooterControls,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { vuetifyButton } from "./controls";
import VuetifySelect from "./controls/VuetifySelect.vue";

/**
 * The select and button the paged footer draws with, shared by the table's
 * own footer and {@link PaginationFooter}.
 *
 * @public
 */
export const pagerControls: PaginationFooterControls = {
  Select: ({ attrs, value, options, onChange }) =>
    h(VuetifySelect, { attrs, value, options, onChange }),
  Button: ({ attrs, content }) => vuetifyButton(attrs, content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

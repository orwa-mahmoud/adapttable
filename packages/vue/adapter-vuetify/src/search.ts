/**
 * The search field — `@adapttable/vuetify/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import { h } from "vue";
import { VIcon } from "vuetify/components/VIcon";

import VuetifyInput from "./controls/VuetifyInput.vue";

/** Draw the search field in the toolbar. @public */
export const search = /* @__PURE__ */ createAdapterSearchFeature(
  ({ attrs, value, onChange, classNames }) =>
    h(
      "div",
      {
        "data-adapttable-part": "search-field",
        class: classNames.searchWrapper,
      },
      h(
        VuetifyInput,
        { attrs, value, type: "search", onChange },
        {
          "prepend-inner": () =>
            h(VIcon, {
              icon: [
                "M9.5 3a6.5 6.5 0 1 0 3.98 11.64L19.84 21 21 19.84l-6.36-6.36A6.5 6.5 0 0 0 9.5 3m0 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9",
              ],
              "aria-hidden": "true",
              "data-adapttable-part": "search-icon",
              class: classNames.searchIcon,
            }),
        }
      )
    )
);

/**
 * The search field — `@adapttable/quasar/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import { QIcon } from "quasar";
import { h } from "vue";

import QuasarInput from "./controls/QuasarInput.vue";

/** Draw the search field in the toolbar. @public */
export const search = /* @__PURE__ */ createAdapterSearchFeature(
  ({ attrs, label, value, onChange, classNames }) =>
    h(
      "div",
      {
        "data-adapttable-part": "search-field",
        class: classNames.searchWrapper,
      },
      h(
        QuasarInput,
        {
          control: {
            attrs: Object.fromEntries(
              Object.entries(attrs).filter(([key]) => key !== "onInput")
            ),
            label,
            value,
            type: "search",
            onChange,
          },
        },
        {
          // The field's own prepend sizes and colours the icon.
          prepend: () =>
            h(
              QIcon,
              {
                "aria-hidden": "true",
                "data-adapttable-part": "search-icon",
                class: classNames.searchIcon,
              },
              {
                default: () =>
                  h(
                    "svg",
                    {
                      viewBox: "0 0 24 24",
                      fill: "none",
                      stroke: "currentColor",
                      "stroke-width": 2,
                      "stroke-linecap": "round",
                    },
                    [
                      h("circle", { cx: 10, cy: 10, r: 6 }),
                      h("path", { d: "m15 15 5 5" }),
                    ]
                  ),
              }
            ),
        }
      )
    )
);

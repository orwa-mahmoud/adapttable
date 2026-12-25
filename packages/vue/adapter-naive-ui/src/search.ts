/**
 * The search field — `@adapttable/naive-ui/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import { NIcon } from "naive-ui";
import { h } from "vue";

import { naiveInput } from "./controls/input";

/** Draw the search field in the toolbar. @public */
export const search = /* @__PURE__ */ createAdapterSearchFeature(
  ({ attrs, value, onChange, classNames: names }) =>
    h(
      "div",
      { class: names.searchWrapper, "data-adapttable-part": "search-field" },
      [
        naiveInput({
          attrs,
          value,
          onChange,
          prefix: () =>
            h(
              NIcon,
              { "aria-hidden": "true" },
              {
                default: () =>
                  h(
                    "svg",
                    {
                      "data-adapttable-part": "search-icon",
                      class: names.searchIcon,
                      viewBox: "0 0 24 24",
                      focusable: "false",
                      fill: "none",
                      stroke: "currentColor",
                    },
                    [
                      h("circle", { cx: 10, cy: 10, r: 6 }),
                      h("path", { d: "m15 15 5 5" }),
                    ]
                  ),
              }
            ),
        }),
      ]
    )
);

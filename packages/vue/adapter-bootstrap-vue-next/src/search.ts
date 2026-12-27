/**
 * The search field — `@adapttable/bootstrap-vue-next/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import { BInputGroup, BInputGroupText } from "bootstrap-vue-next";
import { h } from "vue";

import BvnInput from "./controls/BvnInput.vue";
import { bvnIcon } from "./controls/icon";

/** Draw the search field in the toolbar. @public */
export const search = /* @__PURE__ */ createAdapterSearchFeature(
  ({ attrs, label, value, onChange, classNames }) => {
    const inputAttrs = Object.fromEntries(
      Object.entries(attrs).filter(
        ([key]) => !["value", "type", "onInput"].includes(key)
      )
    );
    return h(
      "div",
      {
        "data-adapttable-part": "search-field",
        class: classNames.searchWrapper,
      },
      h(
        BInputGroup,
        { size: "sm" },
        {
          // BootstrapVue Next's own input group holds the icon before the field.
          prepend: () =>
            h(
              BInputGroupText,
              { tag: "span" },
              {
                default: () =>
                  bvnIcon(
                    {
                      "aria-hidden": "true",
                      "data-adapttable-part": "search-icon",
                      class: classNames.searchIcon,
                    },
                    h(
                      "svg",
                      {
                        viewBox: "0 0 24 24",
                        width: "1em",
                        height: "1em",
                        fill: "none",
                        stroke: "currentColor",
                      },
                      [
                        h("circle", { cx: 10, cy: 10, r: 6 }),
                        h("path", { d: "m15 15 5 5" }),
                      ]
                    )
                  ),
              }
            ),
          default: () =>
            h(BvnInput, {
              ...inputAttrs,
              type: "search",
              value,
              "aria-label": label,
              onChange,
            }),
        }
      )
    );
  }
);

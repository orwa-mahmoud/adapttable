/**
 * The search field — `@adapttable/element-plus/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import { ElIcon } from "element-plus";
import { h } from "vue";

import ElementInput from "./controls/ElementInput.vue";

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
        ElementInput,
        {
          ...inputAttrs,
          type: "search",
          value,
          "aria-label": label,
          onChange,
        },
        {
          // Element Plus's own prefix places the icon inside the field.
          prefix: () =>
            h(
              ElIcon,
              {
                "aria-hidden": "true",
                "data-adapttable-part": "search-icon",
                class: ["el-input__icon", classNames.searchIcon],
              },
              {
                default: () =>
                  h(
                    "svg",
                    {
                      viewBox: "0 0 24 24",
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
        }
      )
    );
  }
);

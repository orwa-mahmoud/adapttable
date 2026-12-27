/**
 * The search field — `@adapttable/ant-design-vue/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import { h } from "vue";

import AntdInput from "./controls/AntdInput.vue";
import { antdIcon } from "./controls/icon";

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
        AntdInput,
        {
          ...inputAttrs,
          type: "search",
          value,
          "aria-label": label,
          inputClass: classNames.searchInput,
          onChange,
        },
        {
          // Ant Design Vue's own prefix places the icon inside the field.
          prefix: () =>
            antdIcon(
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
      )
    );
  }
);

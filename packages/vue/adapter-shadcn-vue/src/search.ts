/**
 * The search field — `@adapttable/shadcn-vue/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import { Search } from "@lucide/vue";
import { h } from "vue";

import { shadcnInput } from "./controls";

/** Draw the search field in the toolbar. @public */
export const search = /* @__PURE__ */ createAdapterSearchFeature(
  ({ attrs, label, value, onChange, classNames }) =>
    h(
      "div",
      {
        class: classNames.searchWrapper,
        "data-adapttable-part": "search-field",
      },
      [
        h(Search, {
          class: classNames.searchIcon,
          "aria-hidden": true,
          "data-adapttable-part": "search-icon",
        }),
        shadcnInput({
          attrs: {
            ...Object.fromEntries(
              Object.entries(attrs).filter(
                ([key]) => !["value", "onInput", "type"].includes(key)
              )
            ),
            type: "search",
            "aria-label": label,
          },
          value,
          onChange,
        }),
      ]
    )
);

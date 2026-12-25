/**
 * The search field — `@adapttable/nuxt-ui/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import { createAdapterSearchFeature } from "@adapttable/vue/adapter";
import { h } from "vue";

import { withoutAttrs } from "./controls/attrs";
import NuxtInput from "./controls/NuxtInput.vue";
import type { NuxtLeadingSlot } from "./controls/types";

/** Draw the search field in the toolbar. @public */
export const search = /* @__PURE__ */ createAdapterSearchFeature(
  ({ attrs, label, value, onChange, classNames }) => {
    const input = withoutAttrs(attrs, ["onInput", "class"]);
    return h(
      "div",
      {
        class: classNames.searchWrapper,
        "data-adapttable-part": "search-field",
      },
      [
        h(
          NuxtInput,
          {
            control: {
              attrs: input,
              label,
              value,
              onChange,
              type: "search",
            },
            className: classNames.searchInput,
          },
          {
            // The glyph is drawn in place, so no icon collection has to
            // hold it; its size and colour are the input's own.
            leading: ({ ui }: NuxtLeadingSlot) =>
              h(
                "svg",
                {
                  "aria-hidden": "true",
                  "data-adapttable-part": "search-icon",
                  class: ui.leadingIcon({ class: classNames.searchIcon }),
                  viewBox: "0 0 24 24",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": 2,
                },
                [
                  h("circle", { cx: 10, cy: 10, r: 6 }),
                  h("path", { d: "m15 15 5 5" }),
                ]
              ),
          }
        ),
      ]
    );
  }
);

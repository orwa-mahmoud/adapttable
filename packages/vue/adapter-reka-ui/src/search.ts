/**
 * The search field — `@adapttable/reka-ui/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import {
  createAdapterSearchFeature,
  searchGlyph,
} from "@adapttable/vue/adapter";
import { Label } from "reka-ui";
import { h } from "vue";

import { rekaInput } from "./controls/basic";

/** Draw the search field in the toolbar. @public */
export const search = /* @__PURE__ */ createAdapterSearchFeature(
  ({ attrs, label, value, onChange, classNames }) => {
    // The model callback replaces the Chrome native input listener exactly once.
    const inputAttrs = { ...attrs };
    delete inputAttrs.onInput;
    return h(
      Label,
      {
        "data-adapttable-part": "search-field",
        class: ["at-reka-search", classNames.searchWrapper],
      },
      {
        default: () => [
          h("span", { class: "at-reka-visually-hidden" }, label),
          searchGlyph(classNames.searchIcon),
          rekaInput({ attrs: inputAttrs, type: "search", value, onChange }),
        ],
      }
    );
  }
);

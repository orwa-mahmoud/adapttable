/**
 * The search field — `@adapttable/vue-ark-ui/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import {
  createAdapterSearchFeature,
  searchGlyph,
} from "@adapttable/vue/adapter";
import { ark } from "@ark-ui/vue/factory";
import { h } from "vue";

import { arkInput } from "./controls/basic";

/** Draw the search field in the toolbar. @public */
export const search = /* @__PURE__ */ createAdapterSearchFeature(
  ({ attrs, label, value, onChange, classNames }) => {
    // The model callback replaces the Chrome native input listener exactly once.
    const inputAttrs = { ...attrs };
    delete inputAttrs.onInput;
    return h(
      ark.label,
      {
        "data-adapttable-part": "search-field",
        class: ["adapttable-ark-ui-search", classNames.searchWrapper],
      },
      {
        default: () => [
          h("span", { class: "adapttable-ark-ui-visually-hidden" }, label),
          searchGlyph(classNames.searchIcon),
          arkInput({ attrs: inputAttrs, type: "search", value, onChange }),
        ],
      }
    );
  }
);

/**
 * The search field — `@adapttable/vue-headless-ui/search`.
 *
 * `search()` draws the kit's field in the toolbar. Without it the table draws
 * no search field; its source can still be searched.
 */
import {
  createAdapterSearchFeature,
  searchGlyph,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { headlessInput } from "./controls/basic";
import { HeadlessLabel } from "./controls/primitive";

/** Draw the search field in the toolbar. @public */
export const search = /* @__PURE__ */ createAdapterSearchFeature(
  ({ attrs, label, value, onChange, classNames }) => {
    // The model callback replaces the Chrome native input listener exactly once.
    const inputAttrs = { ...attrs };
    delete inputAttrs.onInput;
    return h(
      HeadlessLabel,
      {
        "data-adapttable-part": "search-field",
        class: ["at-headless-search", classNames.searchWrapper],
      },
      {
        default: () => [
          h("span", { class: "at-headless-visually-hidden" }, label),
          searchGlyph(classNames.searchIcon),
          headlessInput({
            attrs: inputAttrs,
            type: "search",
            value,
            onChange,
          }),
        ],
      }
    );
  }
);

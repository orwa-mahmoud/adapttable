import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  type PaginationFooterControls,
  statesOnDemand,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { withoutAttrs } from "./controls/attrs";
import NuxtButton from "./controls/NuxtButton.vue";
import NuxtInput from "./controls/NuxtInput.vue";
import NuxtSelect from "./controls/NuxtSelect.vue";
import type { NuxtLeadingSlot } from "./controls/types";
import { NuxtMobileCards } from "./table/cards";
import { nuxtLoading } from "./table/loading";
import { NuxtDesktopTable } from "./table/renderers";

/** Nuxt UI's empty state, alert and progress, loaded with the first of them. */
const states = /* @__PURE__ */ statesOnDemand(
  () => import("./table/states").then((part) => part.nuxtStates),
  ({ attrs, content }) => h(NuxtButton, { attrs }, () => content)
);

export function nuxtSurface<TRow>(
  table: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    Search: ({ attrs, label, value, onChange, classNames }) => {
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
    },
    ...pagerControls,
    Loading: nuxtLoading,
    ...states,
    Desktop: (props) => h(NuxtDesktopTable<TRow>, { ...props, slots: table }),
    Mobile: (props) => h(NuxtMobileCards<TRow>, { ...props, slots: table }),
  };
}

/**
 * The select and button the paged footer draws with, shared by the table's
 * own footer and {@link PaginationFooter}.
 *
 * @public
 */
export const pagerControls: PaginationFooterControls = {
  Select: (control) => h(NuxtSelect, { control }),
  Button: ({ attrs, content }) => h(NuxtButton, { attrs }, () => content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

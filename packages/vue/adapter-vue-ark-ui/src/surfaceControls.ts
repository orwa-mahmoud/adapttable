import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  DesktopTableChrome,
  MobileCardsChrome,
  type PaginationFooterControls,
  skeletonLoading,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { ark } from "@ark-ui/vue/factory";
import { h } from "vue";

import { arkButton, arkInput } from "./controls/basic";
import { arkSelect } from "./controls/select";

/** Ark UI has no table or card part: semantic Chrome renders both with the kit's controls. */
export function arkSurfaceControls<TRow>(
  table: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    Search: ({ attrs, label, value, onChange, classNames }) => {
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
            h(
              "svg",
              {
                "data-adapttable-part": "search-icon",
                class: classNames.searchIcon,
                viewBox: "0 0 24 24",
                width: 16,
                height: 16,
                "aria-hidden": true,
                fill: "none",
                stroke: "currentColor",
              },
              [
                h("circle", { cx: 10, cy: 10, r: 6 }),
                h("path", { d: "m15 15 5 5" }),
              ]
            ),
            arkInput({ attrs: inputAttrs, type: "search", value, onChange }),
          ],
        }
      );
    },
    ...pagerControls,
    Loading: (props) =>
      skeletonLoading(
        props,
        "adapttable-ark-ui-skeleton",
        "adapttable-ark-ui-loading-line"
      ),
    Desktop: (props) => h(DesktopTableChrome<TRow>, { ...props, slots: table }),
    Mobile: (props) => h(MobileCardsChrome<TRow>, { ...props, slots: table }),
  };
}

/**
 * The select and button the paged footer draws with, shared by the table's
 * own footer and {@link PaginationFooter}.
 *
 * @public
 */
export const pagerControls: PaginationFooterControls = {
  Select: arkSelect,
  Button: ({ attrs, content }) => arkButton(attrs, content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

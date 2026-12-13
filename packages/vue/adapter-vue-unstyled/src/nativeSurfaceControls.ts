import {
  type DataTableSurfaceSlots,
  DesktopTableChrome,
  MobileCardsChrome,
  type TableChromeSlots,
  createPaginationFooter,
  type PaginationFooterControls,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { NativeLoadingState } from "./NativeLoadingState";

const liveStyle = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  border: 0,
} as const;

/** Native HTML is the Unstyled kit's required paint. */
export function nativeSurfaceControls<TRow>(
  table: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    Search: ({ attrs, label, classNames }) =>
      h(
        "label",
        {
          "data-adapttable-part": "search-field",
          class: classNames.searchWrapper,
          style: {
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            minInlineSize: 0,
          },
        },
        [
          h("span", { style: liveStyle }, label),
          h(
            "svg",
            {
              "data-adapttable-part": "search-icon",
              class: classNames.searchIcon,
              viewBox: "0 0 24 24",
              width: "16",
              height: "16",
              "aria-hidden": "true",
              focusable: "false",
              style: { flexShrink: 0 },
              fill: "none",
              stroke: "currentColor",
            },
            [
              h("circle", { cx: "10", cy: "10", r: "6" }),
              h("path", { d: "m15 15 5 5" }),
            ]
          ),
          h("input", attrs),
        ]
      ),
    ...pagerControls,
    Loading: (props) => h(NativeLoadingState, props),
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
  Select: ({ attrs, value, options, onChange }) =>
    h(
      "select",
      {
        ...attrs,
        value,
        onChange: (event: Event) => {
          if (event.target instanceof HTMLSelectElement)
            onChange(event.target.value);
        },
      },
      options.map((option) =>
        h("option", { key: option.value, value: option.value }, option.label)
      )
    ),
  Button: ({ attrs, content }) => h("button", attrs, [content]),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

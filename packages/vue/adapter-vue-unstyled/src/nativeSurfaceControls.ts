import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  DesktopTableChrome,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { NativeLoadingState } from "./NativeLoadingState";

/** Native HTML is the Unstyled kit's required paint. */
export function nativeSurfaceControls<TRow>(
  table: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    ...pagerControls,
    Loading: (props) => h(NativeLoadingState, props),
    Desktop: (props) => h(DesktopTableChrome<TRow>, { ...props, slots: table }),
    controls: table,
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

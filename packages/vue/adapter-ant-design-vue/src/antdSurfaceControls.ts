import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  mergeVueAttrs,
  MobileCardsChrome,
  type PaginationFooterControls,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { Alert, Empty, Spin } from "ant-design-vue";
import { h, isVNode, type VNode } from "vue";

import { AntdLoadingState } from "./AntdLoadingState";
import AntdInput from "./controls/AntdInput.vue";
import AntdSelect from "./controls/AntdSelect.vue";
import { antdButton } from "./controls/button";
import { antdIcon } from "./controls/icon";
import { AntdDesktopTable } from "./presentation/AntdDesktopTable";

/** The kit's quiet picture for a table without rows. */
function emptyImage(): VNode | undefined {
  const image: unknown = Empty.PRESENTED_IMAGE_SIMPLE;
  return isVNode(image) ? image : undefined;
}

/** Kit-owned renderers over the binding's optional outer assembly. */
export function antdSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    Search: ({ attrs, label, value, onChange, classNames }) => {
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
    },
    ...pagerControls,
    Loading: (props) => h(AntdLoadingState, props),
    Desktop: (props) => h(AntdDesktopTable<TRow>, { ...props, controls }),
    Mobile: (props) =>
      h(MobileCardsChrome<TRow>, { ...props, slots: controls }),
    Empty: ({ attrs, message, clear }) =>
      h("div", attrs, [
        h(
          Empty,
          { image: emptyImage(), description: message },
          clear
            ? { default: () => antdButton(clear.attrs, clear.label) }
            : undefined
        ),
      ]),
    Error: ({ attrs, title, message, retry }) =>
      h("div", attrs, [
        h(
          Alert,
          {
            type: "error",
            showIcon: true,
            message: title,
            description: message,
          },
          retry
            ? {
                action: () =>
                  antdButton({ ...retry.attrs, size: "small" }, retry.label),
              }
            : undefined
        ),
      ]),
    Refreshing: ({ attrs, label }) =>
      h(
        "div",
        mergeVueAttrs(attrs, { class: "adapttable-ant-design-vue-refreshing" }),
        [h(Spin, { size: "small" }), label]
      ),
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
    h(AntdSelect, { ...attrs, value, options, onChange }),
  Button: ({ attrs, content }) => antdButton(attrs, content),
};

/**
 * The kit's pager as a component the app places itself. Takes what
 * `usePagination` hands back.
 *
 * @public
 */
export const PaginationFooter =
  /* @__PURE__ */ createPaginationFooter(pagerControls);

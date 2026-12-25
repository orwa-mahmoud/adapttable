import {
  createPaginationFooter,
  type DataTableSurfaceSlots,
  mergeVueAttrs,
  type PaginationFooterControls,
  statesOnDemand,
  type TableChromeSlots,
} from "@adapttable/vue/adapter";
import { Empty } from "ant-design-vue";
import { h, isVNode, type VNode } from "vue";

import { AntdLoadingState } from "./AntdLoadingState";
import AntdSelect from "./controls/AntdSelect.vue";
import { antdButton } from "./controls/button";
import { AntdDesktopTable } from "./presentation/AntdDesktopTable";

/** The kit's quiet picture for a table without rows. */
function emptyImage(): VNode | undefined {
  const image: unknown = Empty.PRESENTED_IMAGE_SIMPLE;
  return isVNode(image) ? image : undefined;
}

/** Ant Design Vue's alert and spinner, loaded with the first state drawn. */
const states = /* @__PURE__ */ statesOnDemand(
  () => import("./antdStates").then((part) => part.antdStates),
  ({ attrs, content }) => antdButton(attrs, content)
);

/** Kit-owned renderers over the binding's optional outer assembly. */
export function antdSurfaceControls<TRow>(
  controls: TableChromeSlots<TRow>
): DataTableSurfaceSlots<TRow> {
  return {
    ...pagerControls,
    Loading: (props) => h(AntdLoadingState, props),
    Desktop: (props) => h(AntdDesktopTable<TRow>, { ...props, controls }),
    controls,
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
    Error: states.Error,
    Refreshing: ({ attrs, label }) =>
      states.Refreshing({
        attrs: mergeVueAttrs(attrs, {
          class: "adapttable-ant-design-vue-refreshing",
        }),
        label,
      }),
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

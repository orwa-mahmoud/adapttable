import { withProps } from "@adapttable/vue/adapter";
import { createVNode, type SetupContext } from "vue";

import {
  type FilterPanelProps,
  filterPanelRuntimeProps,
  WidgetFilterPanel,
} from "./FilterPanel";
import { FILTER_WIDGETS } from "./widgets";

/** The panel drawn with every built-in widget. */
export const FilterPanel = /* @__PURE__ */ withProps(function FilterPanel<TRow>(
  props: FilterPanelProps<TRow>,
  context: Pick<SetupContext, "attrs">
) {
  return createVNode(WidgetFilterPanel, {
    ...context.attrs,
    ...props,
    widgets: FILTER_WIDGETS,
  });
}, Object.keys(filterPanelRuntimeProps));

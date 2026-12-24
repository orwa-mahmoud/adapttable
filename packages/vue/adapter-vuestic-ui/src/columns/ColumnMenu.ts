import {
  ColumnMenuChrome,
  type ColumnMenuSlotProps,
  useColumnMenu,
  withProps,
} from "@adapttable/vue/adapter";
import { createVNode, defineComponent, h, type SetupContext } from "vue";

import { vuesticColumnMenuSlots } from "./vuesticColumnMenuControls";

const menuProps = {
  allColumns: null,
  layout: null,
  labels: null,
  hasRowActions: Boolean,
  hasRowReorder: Boolean,
  onAutoSize: null,
  onAutoSizeColumn: null,
  onSortColumn: null,
  onFilterColumn: null,
  onRenameColumn: null,
  onAnnounce: null,
  sortBy: null,
  sortDir: null,
  dir: null,
  groupingPanel: null,
  featureHost: null,
  classNames: null,
  container: null,
} satisfies Record<keyof ColumnMenuSlotProps<unknown>, unknown>;
const VuesticColumnMenuPresentation = defineComponent(
  (props: ColumnMenuSlotProps<unknown>) => {
    const model = useColumnMenu(() => props);
    return () => h(ColumnMenuChrome, { model, slots: vuesticColumnMenuSlots });
  },
  { name: "VuesticColumnMenuPresentation", props: menuProps }
);
export const ColumnMenu = /* @__PURE__ */ withProps(function ColumnMenu<TRow>(
  props: ColumnMenuSlotProps<TRow>,
  context: Pick<SetupContext, "attrs">
) {
  return createVNode(VuesticColumnMenuPresentation, {
    ...context.attrs,
    ...props,
  });
}, menuProps);

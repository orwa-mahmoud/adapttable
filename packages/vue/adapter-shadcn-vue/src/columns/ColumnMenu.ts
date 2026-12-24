import {
  ColumnMenuChrome,
  type ColumnMenuSlotProps,
  useColumnMenu,
  withProps,
} from "@adapttable/vue/adapter";
import { createVNode, defineComponent, h, type SetupContext } from "vue";

import { columnClassNames, columnControls } from "./controls";
import { useManagedPanel } from "./ManagedPanel";

const propNames: (keyof ColumnMenuSlotProps<unknown>)[] = [
  "allColumns",
  "layout",
  "labels",
  "hasRowActions",
  "hasRowReorder",
  "onAutoSize",
  "onAutoSizeColumn",
  "onSortColumn",
  "onFilterColumn",
  "onRenameColumn",
  "onAnnounce",
  "sortBy",
  "sortDir",
  "groupingPanel",
  "dir",
  "featureHost",
  "classNames",
  "container",
];
const Presentation = defineComponent(
  (props: ColumnMenuSlotProps<unknown>) => {
    const model = useColumnMenu(() => ({
      ...props,
      classNames: columnClassNames(props.classNames),
    }));
    const slots = { ...columnControls, Panel: useManagedPanel() };
    return () => h(ColumnMenuChrome, { model, slots });
  },
  { name: "ShadcnColumnMenu", props: propNames }
);
export const ColumnMenu = /* @__PURE__ */ withProps(function ColumnMenu<TRow>(
  props: ColumnMenuSlotProps<TRow>,
  context: Pick<SetupContext, "attrs">
) {
  return createVNode(Presentation, { ...context.attrs, ...props });
}, propNames);

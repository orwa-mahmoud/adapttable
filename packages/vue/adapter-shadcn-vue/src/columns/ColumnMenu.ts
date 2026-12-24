import {
  ColumnMenuChrome,
  type ColumnMenuSlotProps,
  useColumnMenu,
  withProps,
} from "@adapttable/vue/adapter";
import { createVNode, defineComponent, h, type SetupContext } from "vue";

import { columnClassNames, columnControls } from "./controls";
import { useManagedPanel } from "./ManagedPanel";

/** Written bare in a template, a boolean prop is true. */
const declaredProps = {
  allColumns: null,
  layout: null,
  labels: null,
  hasRowActions: { type: Boolean, default: undefined },
  hasRowReorder: { type: Boolean, default: undefined },
  onAutoSize: null,
  onAutoSizeColumn: null,
  onSortColumn: null,
  onFilterColumn: null,
  onRenameColumn: null,
  onAnnounce: null,
  sortBy: null,
  sortDir: null,
  groupingPanel: null,
  dir: null,
  featureHost: null,
  classNames: null,
  container: null,
} satisfies Record<keyof ColumnMenuSlotProps<unknown>, unknown>;
const propNames = Object.keys(
  declaredProps
) as (keyof ColumnMenuSlotProps<unknown>)[];
const Presentation = defineComponent(
  (props: ColumnMenuSlotProps<unknown>) => {
    const model = useColumnMenu(() => ({
      ...props,
      classNames: columnClassNames(props.classNames),
    }));
    const slots = { ...columnControls, Panel: useManagedPanel() };
    return () => h(ColumnMenuChrome, { model, slots });
  },
  { name: "ShadcnColumnMenu", props: declaredProps }
);
export const ColumnMenu = /* @__PURE__ */ withProps(function ColumnMenu<TRow>(
  props: ColumnMenuSlotProps<TRow>,
  context: Pick<SetupContext, "attrs">
) {
  return createVNode(Presentation, { ...context.attrs, ...props });
}, propNames);

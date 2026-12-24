import {
  BatchEditBarChrome,
  type BatchEditBarProps,
  type EditingActionButtonProps,
  HistoryButtonsChrome,
  RowEditActionsChrome,
  type RowEditActionsProps,
  type UndoRedoControlProps,
  useDataTableClassNames,
  withProps,
} from "@adapttable/vue/adapter";
import {
  createVNode,
  defineComponent,
  mergeProps,
  type SetupContext,
  type VNodeChild,
} from "vue";

import { shadcnButton } from "../controls";
import { shadcnAction } from "../tableControls";

function editingButton(control: EditingActionButtonProps, className?: string) {
  return shadcnAction(
    mergeProps(control.attrs, { class: className, onClick: control.onClick }),
    [
      control.icon === false ? null : (control.icon as VNodeChild),
      control.label,
    ]
  );
}
const rowProps: (keyof RowEditActionsProps<unknown>)[] = [
  "rowEditing",
  "row",
  "rowId",
  "labels",
  "className",
  "buttonClassName",
  "icons",
  "conflict",
  "showBegin",
];
const RowActionsPresentation = defineComponent(
  (props: RowEditActionsProps<unknown>) => {
    const names = useDataTableClassNames();
    return () =>
      RowEditActionsChrome({
        ...props,
        className: [props.className, names.value.rowEditActions]
          .filter(Boolean)
          .join(" "),
        controls: {
          Button: (control) =>
            editingButton(control, names.value.rowEditButton),
        },
      });
  },
  { name: "ShadcnRowEditActionsPresentation", props: rowProps }
);
export const RowEditActions = /* @__PURE__ */ withProps(function RowEditActions<
  TRow,
>(props: RowEditActionsProps<TRow>, context: Pick<SetupContext, "attrs">) {
  return createVNode(RowActionsPresentation, { ...context.attrs, ...props });
}, rowProps);

const batchProps: (keyof BatchEditBarProps<unknown>)[] = [
  "batch",
  "contested",
  "labels",
  "className",
  "buttonClassName",
];
const BatchBarPresentation = defineComponent(
  (props: BatchEditBarProps<unknown>) => {
    const names = useDataTableClassNames();
    return () =>
      BatchEditBarChrome({
        ...props,
        className: [props.className, names.value.batchEditBar]
          .filter(Boolean)
          .join(" "),
        controls: {
          Button: (control) =>
            editingButton(control, names.value.batchEditButton),
        },
      });
  },
  { name: "ShadcnBatchEditBarPresentation", props: batchProps }
);
export const BatchEditBar = /* @__PURE__ */ withProps(function BatchEditBar<
  TRow,
>(props: BatchEditBarProps<TRow>, context: Pick<SetupContext, "attrs">) {
  return createVNode(BatchBarPresentation, { ...context.attrs, ...props });
}, batchProps);

export const HistoryButtons = defineComponent(
  (props: UndoRedoControlProps) => {
    const names = useDataTableClassNames();
    return () =>
      HistoryButtonsChrome({
        ...props,
        classNames: { ...names.value },
        slots: { Button: shadcnButton },
      });
  },
  {
    name: "ShadcnHistoryButtons",
    props: [
      "onUndo",
      "onRedo",
      "canUndo",
      "canRedo",
      "undoLabel",
      "redoLabel",
      "labels",
      "classNames",
    ],
  }
);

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
/** Written bare in a template, a boolean prop is true. */
const rowDeclaredProps = {
  rowEditing: null,
  row: null,
  rowId: null,
  labels: null,
  className: null,
  buttonClassName: null,
  icons: null,
  conflict: null,
  showBegin: { type: Boolean, default: undefined },
} satisfies Record<keyof RowEditActionsProps<unknown>, unknown>;
const rowProps = Object.keys(
  rowDeclaredProps
) as (keyof RowEditActionsProps<unknown>)[];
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
  { name: "ShadcnRowEditActionsPresentation", props: rowDeclaredProps }
);
export const RowEditActions = /* @__PURE__ */ withProps(function RowEditActions<
  TRow,
>(props: RowEditActionsProps<TRow>, context: Pick<SetupContext, "attrs">) {
  return createVNode(RowActionsPresentation, { ...context.attrs, ...props });
}, rowProps);

/** Written bare in a template, a boolean prop is true. */
const batchDeclaredProps = {
  batch: null,
  contested: { type: Boolean, default: undefined },
  labels: null,
  className: null,
  buttonClassName: null,
} satisfies Record<keyof BatchEditBarProps<unknown>, unknown>;
const batchProps = Object.keys(
  batchDeclaredProps
) as (keyof BatchEditBarProps<unknown>)[];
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
  { name: "ShadcnBatchEditBarPresentation", props: batchDeclaredProps }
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

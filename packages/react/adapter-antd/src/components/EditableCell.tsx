/** The in-place cell editor and editable cell, drawn with antd's inputs. */
import {
  createCellEditor,
  createEditableCell,
  formatMultiDraft,
  type KitCellCheckboxProps,
  type KitCellEditorProps,
  type KitCellInputProps,
  readMultiDraft,
} from "@adapttable/react/adapter";
import {
  Checkbox as AntCheckbox,
  type CheckboxRef,
  Input as AntInput,
  type InputRef,
  type RefSelectProps,
  Select as AntSelect,
} from "antd";
import type { CSSProperties } from "react";

import { editableCellSlots } from "./kitControls";
import { useMobileTarget } from "./mobileTarget";
import { useSteadyRef } from "./useSteadyRef";

const FULL_WIDTH = { width: "100%" } as const;

/**
 * antd's large field in a card, held to a 44 px touch target there; the
 * kit's small field in the table.
 */
function useFieldSize(style?: CSSProperties) {
  const target = useMobileTarget();
  return target
    ? ({
        size: "large",
        style: { ...style, minHeight: target.minHeight },
      } as const)
    : ({ size: "small", style } as const);
}

const statusOf = (error: unknown) =>
  error === undefined ? undefined : "error";

function Checkbox({
  ctrl,
  label,
  aria,
  checked,
  onCheckedChange,
  onKeyDown,
}: Readonly<KitCellCheckboxProps>) {
  const field = useSteadyRef<CheckboxRef>(ctrl.focusRef);
  return (
    <AntCheckbox
      ref={field}
      data-adapttable-part="edit-cell-editor"
      aria-label={label}
      checked={checked}
      onChange={(event) => onCheckedChange(event.target.checked)}
      onKeyDown={onKeyDown}
      {...aria}
    />
  );
}

const optionsOf = (ctrl: KitCellEditorProps["ctrl"]) =>
  ctrl.selectOptions.map((option) => ({
    value: option.value,
    label: option.label,
  }));

/** Several choices: antd's multiple select. */
function MultiSelect({
  ctrl,
  label,
  aria,
  onKeyDown,
}: Readonly<KitCellEditorProps>) {
  const field = useSteadyRef<RefSelectProps>(ctrl.focusRef);
  return (
    <AntSelect
      mode="multiple"
      status={statusOf(ctrl.error)}
      ref={field}
      data-adapttable-part="edit-cell-editor"
      {...aria}
      aria-label={label}
      {...useFieldSize(FULL_WIDTH)}
      options={optionsOf(ctrl)}
      value={readMultiDraft(ctrl.draft)}
      onChange={(values: string[]) => ctrl.setDraft(formatMultiDraft(values))}
      onKeyDown={onKeyDown}
      onBlur={ctrl.commitOnBlur}
    />
  );
}

function Select({
  ctrl,
  label,
  aria,
  onKeyDown,
}: Readonly<KitCellEditorProps>) {
  const field = useSteadyRef<RefSelectProps>(ctrl.focusRef);
  return (
    <AntSelect
      status={statusOf(ctrl.error)}
      ref={field}
      data-adapttable-part="edit-cell-editor"
      {...aria}
      aria-label={label}
      {...useFieldSize(FULL_WIDTH)}
      options={optionsOf(ctrl)}
      value={ctrl.draft}
      onChange={(value: string) => ctrl.setDraft(value)}
      onKeyDown={onKeyDown}
      onBlur={ctrl.commitOnBlur}
    />
  );
}

function Input({
  ctrl,
  label,
  aria,
  type,
  onKeyDown,
}: Readonly<KitCellInputProps>) {
  const field = useSteadyRef<InputRef>(ctrl.focusRef);
  return (
    <AntInput
      status={statusOf(ctrl.error)}
      ref={field}
      data-adapttable-part="edit-cell-editor"
      {...aria}
      aria-label={label}
      {...useFieldSize()}
      type={type}
      value={ctrl.draft}
      onChange={(event) => ctrl.setDraft(event.target.value)}
      onKeyDown={onKeyDown}
      onBlur={ctrl.commitOnBlur}
    />
  );
}

/** The editor for the active cell, with antd's inputs. */
export const AntdCellEditor = /* @__PURE__ */ createCellEditor({
  Checkbox,
  MultiSelect,
  Select,
  Input,
  rendersError: false,
});

/** A cell that edits in place; shows its value until editing starts. */
export const EditableDataCell = /* @__PURE__ */ createEditableCell({
  Editor: AntdCellEditor,
  slots: editableCellSlots,
  rendersError: false,
});

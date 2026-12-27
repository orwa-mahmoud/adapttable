/** The in-place cell editor and editable cell, drawn with Mantine's inputs. */
import {
  createCellEditor,
  createEditableCell,
  formatMultiDraft,
  type KitCellCheckboxProps,
  type KitCellEditorProps,
  type KitCellInputProps,
  readMultiDraft,
  useMobileTarget,
} from "@adapttable/react/adapter";
import {
  Checkbox as MantineCheckbox,
  Input as MantineInput,
  MultiSelect as MantineMultiSelect,
  Select as MantineSelect,
  TextInput,
} from "@mantine/core";

import { editableCellSlots } from "./kitControls";

/**
 * Mantine's medium field in a card, held to a 44 px touch target there; the
 * kit's smallest field in the table.
 */
function useFieldSize() {
  const target = useMobileTarget();
  return target
    ? ({ size: "md", styles: { input: target } } as const)
    : ({ size: "xs" } as const);
}

function Checkbox({
  ctrl,
  label,
  aria,
  error,
  checked,
  onCheckedChange,
  onKeyDown,
}: Readonly<KitCellCheckboxProps>) {
  const { focusRef } = ctrl;
  const refused = error !== undefined;
  return (
    <>
      <MantineCheckbox
        error={refused}
        ref={focusRef}
        data-adapttable-part="edit-cell-editor"
        aria-label={label}
        checked={checked}
        onChange={(event) => onCheckedChange(event.currentTarget.checked)}
        onKeyDown={onKeyDown}
        {...aria}
      />
      {refused ? (
        <MantineInput.Error id={ctrl.errorId}>{error}</MantineInput.Error>
      ) : null}
    </>
  );
}

const optionsOf = (ctrl: KitCellEditorProps["ctrl"]) =>
  ctrl.selectOptions.map((option) => ({
    value: option.value,
    label: option.label,
  }));

function MultiSelect({
  ctrl,
  label,
  aria,
  error,
  onKeyDown,
}: Readonly<KitCellEditorProps>) {
  const { focusRef } = ctrl;
  return (
    <MantineMultiSelect
      error={error}
      {...aria}
      ref={focusRef}
      data-adapttable-part="edit-cell-editor"
      aria-label={label}
      {...useFieldSize()}
      data={optionsOf(ctrl)}
      value={readMultiDraft(ctrl.draft)}
      onChange={(values) => ctrl.setDraft(formatMultiDraft(values))}
      onKeyDown={onKeyDown}
      onBlur={ctrl.commitOnBlur}
    />
  );
}

function Select({
  ctrl,
  label,
  aria,
  error,
  onKeyDown,
}: Readonly<KitCellEditorProps>) {
  const { focusRef } = ctrl;
  return (
    <MantineSelect
      error={error}
      {...aria}
      ref={focusRef}
      data-adapttable-part="edit-cell-editor"
      aria-label={label}
      {...useFieldSize()}
      data={optionsOf(ctrl)}
      value={ctrl.draft}
      onChange={(value) => ctrl.setDraft(value ?? "")}
      onKeyDown={onKeyDown}
      onBlur={ctrl.commitOnBlur}
      allowDeselect={false}
    />
  );
}

function Input({
  ctrl,
  label,
  aria,
  error,
  type,
  onKeyDown,
}: Readonly<KitCellInputProps>) {
  const { focusRef } = ctrl;
  return (
    <TextInput
      error={error}
      {...aria}
      ref={focusRef}
      data-adapttable-part="edit-cell-editor"
      aria-label={label}
      {...useFieldSize()}
      type={type}
      value={ctrl.draft}
      onChange={(event) => ctrl.setDraft(event.currentTarget.value)}
      onKeyDown={onKeyDown}
      onBlur={ctrl.commitOnBlur}
    />
  );
}

/** The editor for the active cell, with Mantine's inputs. */
export const MantineCellEditor = /* @__PURE__ */ createCellEditor({
  Checkbox,
  MultiSelect,
  Select,
  Input,
  rendersError: true,
});

/** A cell that edits in place; shows its value until editing starts. */
export const EditableDataCell = /* @__PURE__ */ createEditableCell({
  Editor: MantineCellEditor,
  slots: editableCellSlots,
  rendersError: true,
});

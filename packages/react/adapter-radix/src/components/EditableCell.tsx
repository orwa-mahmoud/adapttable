/** The in-place cell editor and editable cell, drawn with Radix's inputs. */
import {
  type MultiSelectEditorCheckboxProps,
  MultiSelectEditorChrome,
  type MultiSelectEditorSlots,
} from "@adapttable/react";
import {
  createCellEditor,
  createEditableCell,
  type KitCellCheckboxProps,
  type KitCellEditorProps,
  type KitCellInputProps,
  useMobileTarget,
} from "@adapttable/react/adapter";

import { editableCellSlots } from "./kitControls";
import { Checkbox as UiCheckbox, NativeSelect } from "./primitives";
import { SteadyTextField } from "./SteadyTextField";

/**
 * Radix's largest field in a card, held to a 44 px touch target there; the
 * kit's smallest field in the table.
 */
function useFieldSize() {
  const target = useMobileTarget();
  return target
    ? ({ size: "3", minHeight: target.minHeight } as const)
    : ({ size: "1", minHeight: undefined } as const);
}

/** The multi-select editor's options, as Radix Themes checkboxes. */
function MultiSelectOption({
  label,
  checked,
  onToggle,
  onKeyDown,
  focusRef,
}: Readonly<MultiSelectEditorCheckboxProps>) {
  return (
    <UiCheckbox
      checked={checked}
      onToggle={onToggle}
      onKeyDown={onKeyDown}
      inputRef={focusRef}
    >
      {label}
    </UiCheckbox>
  );
}

const multiSelectSlots: MultiSelectEditorSlots = {
  Checkbox: MultiSelectOption,
};

function Checkbox({
  ctrl,
  label,
  aria,
  checked,
  onCheckedChange,
  onKeyDown,
}: Readonly<KitCellCheckboxProps>) {
  return (
    <UiCheckbox
      size={useFieldSize().size}
      aria-label={label}
      data-adapttable-part="edit-cell-editor"
      {...aria}
      inputRef={ctrl.focusRef}
      checked={checked}
      onKeyDown={onKeyDown}
      onToggle={() => onCheckedChange(!checked)}
    />
  );
}

/** Several choices, as a list of Radix checkboxes. */
function MultiSelect({ ctrl, label, onKeyDown }: Readonly<KitCellEditorProps>) {
  return (
    <MultiSelectEditorChrome
      ctrl={ctrl}
      label={label}
      onKeyDown={onKeyDown}
      slots={multiSelectSlots}
    />
  );
}

/** One choice: Radix's select, committed once chosen or left. */
function Select({
  ctrl,
  label,
  aria,
  onKeyDown,
}: Readonly<KitCellEditorProps>) {
  const field = useFieldSize();
  return (
    <NativeSelect
      size={field.size}
      minHeight={field.minHeight}
      width="100%"
      aria-label={label}
      data-adapttable-part="edit-cell-editor"
      {...aria}
      triggerRef={ctrl.focusRef}
      value={ctrl.draft}
      options={ctrl.selectOptions}
      onKeyDown={onKeyDown}
      onLeave={ctrl.commitOnBlur}
      onValueChange={(value) => {
        ctrl.setDraft(value);
        ctrl.commitOnBlur();
      }}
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
  const { focusRef } = ctrl;
  const field = useFieldSize();
  return (
    <SteadyTextField
      ref={focusRef}
      data-adapttable-part="edit-cell-editor"
      {...aria}
      aria-label={label}
      size={field.size}
      style={
        field.minHeight === undefined
          ? undefined
          : { minHeight: field.minHeight }
      }
      type={type}
      value={ctrl.draft}
      onChange={(event) => ctrl.setDraft(event.target.value)}
      onKeyDown={onKeyDown}
      onBlur={ctrl.commitOnBlur}
    />
  );
}

/** The editor for the active cell, with Radix's inputs. */
export const RadixCellEditor = /* @__PURE__ */ createCellEditor({
  Checkbox,
  MultiSelect,
  Select,
  Input,
  rendersError: false,
});

/** A cell that edits in place; shows its value until editing starts. */
export const EditableDataCell = /* @__PURE__ */ createEditableCell({
  Editor: RadixCellEditor,
  slots: editableCellSlots,
  rendersError: false,
});

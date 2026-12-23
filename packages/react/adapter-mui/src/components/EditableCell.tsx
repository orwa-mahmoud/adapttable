/** The in-place cell editor and editable cell, drawn with MUI's inputs. */
import {
  createCellEditor,
  createEditableCell,
  type KitCellCheckboxProps,
  type KitCellEditorProps,
  type KitCellInputProps,
  multiDraftFromSelect,
  readMultiDraft,
  useMobileTarget,
} from "@adapttable/react/adapter";
import {
  Checkbox as MuiCheckbox,
  FormControl,
  FormHelperText,
  MenuItem,
  TextField,
} from "@mui/material";

import { editableCellSlots } from "./kitControls";

/** MUI's medium field in a card, where it is a touch target. */
const useFieldSize = (): "small" | "medium" =>
  useMobileTarget() ? "medium" : "small";

function Checkbox({
  ctrl,
  label,
  aria,
  error,
  checked,
  onCheckedChange,
  onKeyDown,
}: Readonly<KitCellCheckboxProps>) {
  const input = {
    ref: ctrl.focusRef,
    "aria-label": label,
    "data-adapttable-part": "edit-cell-editor",
    ...aria,
  };
  return (
    <FormControl error={error !== undefined}>
      <MuiCheckbox
        style={useMobileTarget()}
        slotProps={{ input }}
        checked={checked}
        onChange={(_, next) => onCheckedChange(next)}
        onKeyDown={onKeyDown}
      />
      {error === undefined ? null : (
        <FormHelperText id={ctrl.errorId}>{error}</FormHelperText>
      )}
    </FormControl>
  );
}

function MultiSelect({
  ctrl,
  label,
  aria,
  error,
  onKeyDown,
}: Readonly<KitCellEditorProps>) {
  return (
    <TextField
      inputRef={ctrl.focusRef}
      select
      size={useFieldSize()}
      fullWidth
      error={error !== undefined}
      helperText={error}
      value={readMultiDraft(ctrl.draft)}
      onKeyDown={onKeyDown}
      onBlur={ctrl.commitOnBlur}
      data-adapttable-part="edit-cell-editor"
      slotProps={{
        select: {
          multiple: true,
          native: true,
          onChange: (event) => {
            const select = event.target as unknown as HTMLSelectElement;
            ctrl.setDraft(multiDraftFromSelect(select));
          },
        },
        htmlInput: { "aria-label": label, ...aria },
      }}
    >
      {ctrl.selectOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </TextField>
  );
}

function Select({
  ctrl,
  label,
  aria,
  error,
  onKeyDown,
}: Readonly<KitCellEditorProps>) {
  return (
    <TextField
      inputRef={ctrl.focusRef}
      select
      size={useFieldSize()}
      fullWidth
      value={ctrl.draft}
      onChange={(event) => ctrl.setDraft(event.target.value)}
      onKeyDown={onKeyDown}
      onBlur={ctrl.commitOnBlur}
      error={error !== undefined}
      helperText={error}
      data-adapttable-part="edit-cell-editor"
      slotProps={{ htmlInput: { "aria-label": label, ...aria } }}
    >
      {ctrl.selectOptions.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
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
  return (
    <TextField
      inputRef={ctrl.focusRef}
      size={useFieldSize()}
      fullWidth
      type={type}
      value={ctrl.draft}
      onChange={(event) => ctrl.setDraft(event.target.value)}
      onKeyDown={onKeyDown}
      onBlur={ctrl.commitOnBlur}
      error={error !== undefined}
      helperText={error}
      slotProps={{
        htmlInput: {
          "aria-label": label,
          "data-adapttable-part": "edit-cell-editor",
          ...aria,
        },
      }}
    />
  );
}

/** The editor for the active cell, with MUI's inputs. */
export const MuiCellEditor = /* @__PURE__ */ createCellEditor({
  Checkbox,
  MultiSelect,
  Select,
  Input,
  rendersError: true,
});

/** A cell that edits in place; shows its value until editing starts. */
export const EditableDataCell = /* @__PURE__ */ createEditableCell({
  Editor: MuiCellEditor,
  slots: editableCellSlots,
  rendersError: true,
});

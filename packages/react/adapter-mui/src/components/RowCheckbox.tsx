import type { KitCheckboxProps } from "@adapttable/react/adapter";
import { Checkbox as MuiCheckbox } from "@mui/material";

/** The selection checkbox at MUI's table size. */
export function Checkbox({
  checked,
  onCheckedChange,
  indeterminate,
  "aria-label": label,
  label: _label,
  disabled,
  className,
  ...data
}: Readonly<KitCheckboxProps>) {
  return (
    <MuiCheckbox
      {...data}
      className={className}
      disabled={disabled}
      slotProps={{ input: { "aria-label": label } }}
      checked={checked}
      indeterminate={indeterminate}
      onChange={(_, next) => onCheckedChange(next)}
    />
  );
}

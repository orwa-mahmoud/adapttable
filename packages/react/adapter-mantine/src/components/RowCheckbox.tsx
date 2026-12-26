import type { KitCheckboxProps } from "@adapttable/react/adapter";
import { Checkbox as MantineCheckbox } from "@mantine/core";

/** The selection checkbox. */
export function Checkbox({
  checked,
  onCheckedChange,
  indeterminate,
  "aria-label": label,
  label: _label,
  ...rest
}: Readonly<KitCheckboxProps>) {
  return (
    <MantineCheckbox
      {...rest}
      aria-label={label}
      checked={checked}
      indeterminate={indeterminate}
      onChange={(event) => onCheckedChange(event.currentTarget.checked)}
    />
  );
}

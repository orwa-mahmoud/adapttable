import type { KitCheckboxProps } from "@adapttable/react/adapter";

import { Checkbox as UiCheckbox } from "./primitives";

/** The selection checkboxes, at Radix's default size. */
export function Checkbox({
  checked,
  onCheckedChange,
  label: _label,
  ...rest
}: Readonly<KitCheckboxProps>) {
  return (
    <UiCheckbox
      checked={checked}
      onToggle={() => onCheckedChange(!checked)}
      {...rest}
    />
  );
}

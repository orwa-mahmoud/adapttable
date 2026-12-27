import type { KitCheckboxProps } from "@adapttable/react/adapter";

import { useClassNames } from "./classNamesContext";
import { Checkbox as NativeCheckbox } from "./kitPrimitives";

/** The selection checkboxes, each named `checkbox` for the host's styles. */
export function Checkbox(props: Readonly<KitCheckboxProps>) {
  return (
    <NativeCheckbox
      data-adapttable-part="checkbox"
      className={useClassNames().checkbox}
      {...props}
    />
  );
}

import type { EditingActionButtonProps } from "@adapttable/vue/adapter";
import { mergeProps, type VNodeChild } from "vue";

import { vuesticButton } from "../controls/button";

export function vuesticEditingButton(
  control: EditingActionButtonProps,
  className?: string
) {
  return vuesticButton(
    mergeProps(control.attrs, { class: className, onClick: control.onClick }),
    [
      control.icon === false ? null : (control.icon as VNodeChild),
      control.label,
    ]
  );
}

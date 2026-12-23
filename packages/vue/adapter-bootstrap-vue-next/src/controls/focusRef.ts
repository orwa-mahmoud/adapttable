import { focusControlRef as controlRef } from "@adapttable/vue/adapter";
import type { VNodeProps } from "vue";

/** Keep the supported exposed focus handle, including its stable identity. */
export function focusControlRef(
  set: (target: { focus(): void } | null) => void
): VNodeProps["ref"] {
  return controlRef("BootstrapVue Next", set);
}

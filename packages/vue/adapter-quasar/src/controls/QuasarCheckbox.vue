<script setup lang="ts">
import { QCheckbox } from "quasar";
import { computed, shallowRef } from "vue";

import { quasarAttrs, useQuasarControlRef } from "./controlAttrs";
import type { QuasarCheckboxControl } from "./types";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  control: QuasarCheckboxControl;
  className?: string;
  /** Quasar's compact box, for a place beside text such as a heading. */
  dense?: boolean;
}>();
const checkbox = shallowRef<InstanceType<typeof QCheckbox> | null>(null);
const attrs = computed(() =>
  Object.fromEntries(
    Object.entries(quasarAttrs(props.control.attrs)).filter(
      ([key]) =>
        !["checked", "indeterminate", "onChange", "onInput", "type"].includes(
          key
        )
    )
  )
);
useQuasarControlRef(
  () => {
    if (!checkbox.value) return null;
    const element: unknown = checkbox.value.$el;
    return element instanceof HTMLElement ? element : null;
  },
  () => props.control.attrs,
  () => props.control.focusRef
);
function update(value: unknown): void {
  props.control.onChange(value === true);
}
</script>

<template>
  <QCheckbox
    ref="checkbox"
    v-bind="attrs"
    :class="className"
    :dense="dense"
    :model-value="control.indeterminate ? null : control.checked"
    :label="control.label"
    @update:model-value="update"
  />
</template>

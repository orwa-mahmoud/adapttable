<script setup lang="ts">
import { computed } from "vue";
import { VaSelect } from "vuestic-ui";

import { useSelectControl } from "./selectControl";

const {
  disabled = false,
  teleported = false,
  appendTo = undefined,
  ...props
} = defineProps<{
  value: string;
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
  teleported?: boolean;
  appendTo?: HTMLElement | string;
}>();
const emit = defineEmits<{
  change: [value: string];
  visibleChange: [open: boolean];
}>();
const select = useSelectControl({
  disabled: () => disabled,
  teleported: () => teleported,
  appendTo: () => appendTo,
  onVisibleChange: (open) => emit("visibleChange", open),
});
function change(value: unknown): void {
  if (typeof value === "string") emit("change", value);
}
/** Vuestic UI's select props and listeners, which its types only partly declare. */
const bindings = computed((): Record<string, unknown> => ({
  modelValue: props.options.some((option) => option.value === props.value)
    ? props.value
    : undefined,
  options: props.options.map((option) => ({ ...option })),
  textBy: "label",
  valueBy: "value",
  disabled,
  isOpen: select.open.value,
  teleport: select.target.value,
  onKeydownCapture: select.keydown,
  "onUpdate:isOpen": select.visibleChange,
  "onUpdate:modelValue": change,
}));
defineExpose({ focus: select.focus, blur: select.blur });
</script>

<template>
  <VaSelect :ref="select.setControl" v-bind="bindings" />
</template>

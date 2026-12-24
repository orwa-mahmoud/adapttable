<script setup lang="ts">
import { computed } from "vue";
import { VaSelect } from "vuestic-ui";

import { LAYER_CLASS } from "../overlays/layer";
import { useSelectControl } from "./selectControl";

const {
  teleported = false,
  appendTo = undefined,
  ...props
} = defineProps<{
  value: readonly string[];
  options: readonly { value: string; label: string }[];
  teleported?: boolean;
  appendTo?: HTMLElement | string;
}>();
const emit = defineEmits<{
  change: [value: string[]];
  visibleChange: [open: boolean];
}>();
const select = useSelectControl({
  disabled: () => false,
  teleported: () => teleported,
  appendTo: () => appendTo,
  onVisibleChange: (open) => emit("visibleChange", open),
});
function change(value: unknown): void {
  if (
    Array.isArray(value) &&
    value.every((item): item is string => typeof item === "string")
  )
    emit("change", value);
}
/** Vuestic UI's select props and listeners, which its types only partly declare. */
const bindings = computed((): Record<string, unknown> => ({
  modelValue: [...props.value],
  multiple: true,
  options: props.options.map((option) => ({ ...option })),
  textBy: "label",
  valueBy: "value",
  isOpen: select.open.value,
  teleport: select.target.value,
  contentClass: LAYER_CLASS,
  onKeydownCapture: select.keydown,
  "onUpdate:isOpen": select.visibleChange,
  "onUpdate:modelValue": change,
}));
defineExpose({ focus: select.focus, blur: select.blur });
</script>

<template>
  <VaSelect :ref="select.setControl" v-bind="bindings" />
</template>

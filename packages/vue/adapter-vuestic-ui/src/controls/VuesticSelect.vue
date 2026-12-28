<script setup lang="ts">
import { computed } from "vue";
import { VaSelect } from "vuestic-ui";

import { LAYER_CLASS } from "../overlays/layer";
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
/**
 * What the select shows while none of its choices is chosen: its empty choice
 * by name, or the value it holds.
 */
const placeholder = computed(() =>
  props.value === ""
    ? props.options.find((option) => option.value === "")?.label
    : props.value
);
/** Vuestic UI's select props and listeners, which its types only partly declare. */
const bindings = computed((): Record<string, unknown> => ({
  // VaSelect counts "" as a chosen value and draws nothing for it, so the empty
  // choice is told as no choice, and the placeholder names it.
  modelValue: props.options.some(
    (option) => option.value !== "" && option.value === props.value
  )
    ? props.value
    : undefined,
  options: props.options.map((option) => ({ ...option })),
  placeholder: placeholder.value,
  textBy: "label",
  valueBy: "value",
  disabled,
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

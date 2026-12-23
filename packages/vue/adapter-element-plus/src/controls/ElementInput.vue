<script setup lang="ts">
import { useElementClass, useElementRef } from "@adapttable/vue/adapter";
import { ElInput, type InputInstance } from "element-plus";
import { computed, type CSSProperties, mergeProps, shallowRef } from "vue";

defineOptions({ inheritAttrs: false });
const {
  type = "text",
  disabled = false,
  inputStyle = undefined,
  inputRef = undefined,
  inputClass = undefined,
  ...props
} = defineProps<{
  value: string;
  type?:
    | "text"
    | "search"
    | "number"
    | "date"
    | "datetime-local"
    | "time"
    | "email"
    | "url"
    | "tel"
    | "textarea";
  disabled?: boolean;
  inputStyle?: CSSProperties;
  inputRef?: (element: HTMLInputElement | HTMLTextAreaElement | null) => void;
  /** A class for the native field, beside the one the wrapper takes. */
  inputClass?: string;
}>();
defineSlots<{
  /** Drawn inside the field, before the text, by Element Plus's own prefix. */
  prefix?: () => unknown;
}>();
const emit = defineEmits<{ change: [value: string] }>();
const control = shallowRef<InputInstance>();
const input = computed(() => control.value?.input ?? control.value?.textarea);
useElementRef(
  () => input.value,
  () => inputRef
);
useElementClass(
  () => input.value,
  () => inputClass
);
defineExpose({ input, focus: () => control.value?.focus() });
</script>

<template>
  <ElInput
    ref="control"
    v-bind="mergeProps($attrs, { value: props.value })"
    :model-value="props.value"
    :type="type"
    :disabled="disabled"
    :input-style="inputStyle"
    :validate-event="false"
    @update:model-value="emit('change', $event)"
  >
    <template v-if="$slots.prefix" #prefix><slot name="prefix" /></template>
  </ElInput>
</template>

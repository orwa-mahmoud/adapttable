<script setup lang="ts">
import { scheduleTick, useElementRef } from "@adapttable/vue/adapter";
import { BFormInput, BFormTextarea } from "bootstrap-vue-next";
import {
  type ComponentPublicInstance,
  computed,
  type CSSProperties,
  shallowRef,
} from "vue";

defineOptions({ inheritAttrs: false });
const {
  type = "text",
  disabled = false,
  inputStyle = undefined,
  inputRef = undefined,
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
}>();
const emit = defineEmits<{ change: [value: string] }>();
const control = shallowRef<ComponentPublicInstance>();
/** BootstrapVue Next's field is the native element itself. */
const input = computed((): HTMLInputElement | HTMLTextAreaElement | null => {
  const host: unknown = control.value?.$el;
  if (host == null) return null;
  return host instanceof HTMLInputElement || host instanceof HTMLTextAreaElement
    ? host
    : null;
});
/**
 * The host owns the value. BootstrapVue Next keeps a typed value pending in
 * the field until its model changes, so the field is set back to the value
 * the host still holds once the host has had its chance to accept the change.
 */
function change(value: unknown): void {
  // The kit reports a field's text; anything else is no value.
  emit("change", typeof value === "string" ? value : "");
  scheduleTick(() => {
    const field = input.value;
    if (field && field.value !== props.value) field.value = props.value;
  });
}
useElementRef(
  () => input.value,
  () => inputRef
);
defineExpose({ input, focus: () => input.value?.focus() });
</script>

<template>
  <BFormTextarea
    v-if="type === 'textarea'"
    ref="control"
    v-bind="$attrs"
    :model-value="props.value"
    :disabled="disabled"
    :style="inputStyle"
    size="sm"
    @update:model-value="change"
  />
  <BFormInput
    v-else
    ref="control"
    v-bind="$attrs"
    :model-value="props.value"
    :type="type"
    :disabled="disabled"
    :style="inputStyle"
    size="sm"
    @update:model-value="change"
  />
</template>

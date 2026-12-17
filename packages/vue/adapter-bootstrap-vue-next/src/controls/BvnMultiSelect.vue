<script setup lang="ts">
import { scheduleTick } from "@adapttable/vue/adapter";
import { BFormSelect } from "bootstrap-vue-next";
import { type ComponentPublicInstance, computed, shallowRef } from "vue";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  value: readonly string[];
  options: readonly { value: string; label: string }[];
}>();
const emit = defineEmits<{ change: [value: string[]] }>();
const control = shallowRef<ComponentPublicInstance>();
/** BootstrapVue Next's select is the native element itself. */
const field = computed((): HTMLSelectElement | null => {
  const host: unknown = control.value?.$el;
  if (host == null) return null;
  return host instanceof HTMLSelectElement ? host : null;
});
const options = computed(() =>
  props.options.map((option) => ({ value: option.value, text: option.label }))
);
/** The list shows every option up to a height a cell editor can hold. */
const rows = computed(() => Math.min(Math.max(props.options.length, 2), 6));
/**
 * The host owns the value. A native list keeps the options the user picked,
 * so each is set back to what the host still holds once the host has had its
 * chance to accept the change.
 */
function change(value: unknown): void {
  if (
    Array.isArray(value) &&
    value.every((item): item is string => typeof item === "string")
  )
    emit("change", value);
  scheduleTick(() => {
    const select = field.value;
    if (!select) return;
    for (const option of select.options)
      option.selected = props.value.includes(option.value);
  });
}
// A parent ref resolves before this template ref does, so a focus requested
// while the select mounts waits a tick for it.
function focus(): void {
  if (field.value) field.value.focus();
  else scheduleTick(() => field.value?.focus());
}
defineExpose({ focus, blur: () => field.value?.blur() });
</script>

<template>
  <BFormSelect
    ref="control"
    v-bind="$attrs"
    :model-value="[...props.value]"
    multiple
    :select-size="rows"
    :options="options"
    size="sm"
    @update:model-value="change"
  />
</template>

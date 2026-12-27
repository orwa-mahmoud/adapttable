<script setup lang="ts">
import { scheduleTick } from "@adapttable/vue/adapter";
import { BFormSelect } from "bootstrap-vue-next";
import { type ComponentPublicInstance, computed, shallowRef } from "vue";

defineOptions({ inheritAttrs: false });
const { disabled = false, ...props } = defineProps<{
  value: string;
  options: readonly { value: string; label: string }[];
  disabled?: boolean;
}>();
const emit = defineEmits<{ change: [value: string] }>();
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
/** The value is none of the choices, so the list says what the control holds. */
const unlisted = computed(() =>
  props.options.every((option) => option.value !== props.value)
);
/**
 * The host owns the value. A native select keeps the option the user picked,
 * so it is set back to the value the host still holds once the host has had
 * its chance to accept the change.
 */
function change(value: unknown): void {
  if (typeof value === "string") emit("change", value);
  scheduleTick(() => {
    const select = field.value;
    if (select && select.value !== props.value) select.value = props.value;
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
    :model-value="props.value"
    :options="options"
    :disabled="disabled"
    size="sm"
    @update:model-value="change"
  >
    <template v-if="unlisted" #first>
      <option :value="props.value" hidden>{{ props.value }}</option>
    </template>
  </BFormSelect>
</template>

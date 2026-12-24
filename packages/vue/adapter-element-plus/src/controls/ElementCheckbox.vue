<script setup lang="ts">
import {
  type KitCheckboxProps,
  useControlledCheckbox,
} from "@adapttable/vue/adapter";
import { type CheckboxInstance, ElCheckbox } from "element-plus";
import { computed, shallowRef } from "vue";

defineOptions({ inheritAttrs: false });
const {
  indeterminate = false,
  disabled = false,
  readonly = false,
  labelVisible = false,
  inputRef = undefined,
  ...props
} = defineProps<KitCheckboxProps>();
const emit = defineEmits<{ change: [checked: boolean] }>();
const control = shallowRef<CheckboxInstance>();
const input = computed((): HTMLInputElement | null => {
  const host: unknown = control.value?.$el;
  if (host == null) return null;
  if (!(host instanceof HTMLLabelElement))
    throw new Error(
      "AdaptTable: Element Plus checkbox must render its associated label host."
    );
  const field = host.control;
  if (!(field instanceof HTMLInputElement))
    throw new Error(
      "AdaptTable: Element Plus checkbox label must own an input."
    );
  return field;
});
const { requestChange } = useControlledCheckbox(
  input,
  () => ({
    checked: props.checked,
    indeterminate,
    disabled,
    readonly,
    inputRef,
  }),
  (checked) => emit("change", checked)
);
defineExpose({ input, focus: () => input.value?.focus() });
</script>

<template>
  <ElCheckbox
    ref="control"
    v-bind="$attrs"
    :model-value="props.checked"
    :indeterminate="indeterminate"
    :disabled="disabled || readonly"
    :validate-event="false"
    @update:model-value="requestChange"
  >
    <span
      :class="{
        'adapttable-element-plus-visually-hidden': !labelVisible,
      }"
      >{{ props.label }}</span
    >
  </ElCheckbox>
</template>

<script setup lang="ts">
import {
  type KitCheckboxProps,
  useControlledCheckbox,
} from "@adapttable/vue/adapter";
import { Checkbox } from "ant-design-vue";
import { type ComponentPublicInstance, computed, shallowRef, watch } from "vue";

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
const control = shallowRef<ComponentPublicInstance>();
const input = computed((): HTMLInputElement | null => {
  const host: unknown = control.value?.$el;
  if (host == null) return null;
  if (!(host instanceof HTMLLabelElement))
    throw new Error(
      "AdaptTable: Ant Design Vue checkbox must render its associated label host."
    );
  const field = host.control;
  if (!(field instanceof HTMLInputElement))
    throw new Error(
      "AdaptTable: Ant Design Vue checkbox label must own an input."
    );
  return field;
});
const { reconcile, requestChange } = useControlledCheckbox(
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
// Ant Design Vue draws the mixed state with a class only, so the native
// property follows the controlled values here.
watch([() => props.checked, () => indeterminate], reconcile);
defineExpose({ input, focus: () => input.value?.focus() });
</script>

<template>
  <Checkbox
    ref="control"
    v-bind="$attrs"
    :checked="props.checked"
    :indeterminate="indeterminate"
    :disabled="disabled || readonly"
    @update:checked="requestChange"
  >
    <span
      :class="{
        'adapttable-ant-design-vue-visually-hidden': !labelVisible,
      }"
      >{{ props.label }}</span
    >
  </Checkbox>
</template>

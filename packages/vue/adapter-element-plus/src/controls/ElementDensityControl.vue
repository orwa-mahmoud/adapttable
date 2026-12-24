<script setup lang="ts">
import {
  type DensityChooserSlots,
  useDensityRadios,
} from "@adapttable/vue/adapter";
import { ElRadioButton, ElRadioGroup } from "element-plus";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  control: Parameters<DensityChooserSlots["Control"]>[0];
}>();
const { radioRef, change } = useDensityRadios(
  "Element Plus",
  () => props.control
);
</script>

<template>
  <ElRadioGroup
    v-bind="props.control.attrs"
    :model-value="props.control.value"
    :validate-event="false"
    @update:model-value="change"
  >
    <ElRadioButton
      v-for="option in props.control.options"
      :key="option.value"
      :ref="(instance) => radioRef(option.value, instance)"
      :value="option.value"
      >{{ option.label }}</ElRadioButton
    >
  </ElRadioGroup>
</template>

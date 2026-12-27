<script setup lang="ts">
import {
  type DensityChooserSlots,
  useDensityRadios,
} from "@adapttable/vue/adapter";
import { RadioButton, RadioGroup } from "ant-design-vue";
import { useId } from "vue";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  control: Parameters<DensityChooserSlots["Control"]>[0];
}>();
const name = `adapttable-density-${useId()}`;
const { radioRef, change } = useDensityRadios(
  "Ant Design Vue",
  () => props.control
);
</script>

<template>
  <RadioGroup
    :name="name"
    v-bind="{ ...props.control.attrs, role: 'radiogroup' }"
    :value="props.control.value"
    button-style="solid"
    @update:value="change"
  >
    <RadioButton
      v-for="option in props.control.options"
      :key="option.value"
      :ref="(instance) => radioRef(option.value, instance)"
      :value="option.value"
      >{{ option.label }}</RadioButton
    >
  </RadioGroup>
</template>

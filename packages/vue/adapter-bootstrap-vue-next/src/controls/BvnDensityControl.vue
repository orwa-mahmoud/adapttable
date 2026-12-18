<script setup lang="ts">
import {
  type DensityChooserSlots,
  scheduleTick,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { BFormRadio, BFormRadioGroup } from "bootstrap-vue-next";
import { type ComponentPublicInstance, shallowRef, useId, watch } from "vue";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  control: Parameters<DensityChooserSlots["Control"]>[0];
}>();
const active = useScopeActivity();
const name = `adapttable-density-${useId()}`;
const group = shallowRef<ComponentPublicInstance>();
let generation = 0;

function fields(): HTMLInputElement[] {
  const host: unknown = group.value?.$el;
  if (host == null) return [];
  return host instanceof HTMLElement
    ? [...host.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
    : [];
}
function reconcile(): void {
  const ticket = generation;
  scheduleTick(() => {
    if (!active.value || ticket !== generation) return;
    for (const field of fields())
      field.checked = field.value === props.control.value;
  });
}
watch(
  active,
  () => {
    generation += 1;
    reconcile();
  },
  { flush: "sync" }
);
watch(() => props.control.value, reconcile);
function change(value: unknown): void {
  if (!active.value || (value !== "compact" && value !== "comfortable")) return;
  props.control.onChange(value);
  // Native radio activation unchecks its sibling before the host can reject.
  reconcile();
}
</script>

<template>
  <BFormRadioGroup
    ref="group"
    :name="name"
    v-bind="props.control.attrs"
    :model-value="props.control.value"
    buttons
    button-variant="outline-secondary"
    size="sm"
    @update:model-value="change"
  >
    <BFormRadio
      v-for="option in props.control.options"
      :key="option.value"
      :value="option.value"
      >{{ option.label }}</BFormRadio
    >
  </BFormRadioGroup>
</template>

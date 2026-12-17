<script setup lang="ts">
import {
  type DensityChooserSlots,
  scheduleTick,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import {
  RadioGroupItem,
  RadioGroupItemControl,
  RadioGroupItemHiddenInput,
  RadioGroupItemText,
  RadioGroupRoot,
} from "@ark-ui/vue";
import { type ComponentPublicInstance, useId, watch } from "vue";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  control: Parameters<DensityChooserSlots["Control"]>[0];
}>();
const active = useScopeActivity();
const name = `adapttable-density-${useId()}`;
const items = new Map<string, HTMLElement>();
let generation = 0;

/**
 * A native radio checks itself and clears its sibling before the host
 * answers. Each input is put back to the value the binding holds, so a
 * rejected choice never stays checked.
 */
function reconcile(): void {
  const ticket = generation;
  const owned = [...items];
  scheduleTick(() => {
    if (!active.value || ticket !== generation) return;
    for (const [value, item] of owned) {
      const input = item.querySelector<HTMLInputElement>('input[type="radio"]');
      if (items.get(value) === item && input?.isConnected)
        input.checked = value === props.control.value;
    }
  });
}
function itemRef(
  value: string,
  instance: Element | ComponentPublicInstance | null
): void {
  if (instance === null) {
    items.delete(value);
    return;
  }
  const host: unknown = "$el" in instance ? instance.$el : instance;
  if (!(host instanceof HTMLElement))
    throw new Error(
      "AdaptTable: an Ark UI density choice must render its own label element."
    );
  items.set(value, host);
  reconcile();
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
function change(details: { readonly value: string | null }): void {
  const value = details.value;
  if (active.value && (value === "compact" || value === "comfortable"))
    props.control.onChange(value);
  reconcile();
}
</script>

<template>
  <RadioGroupRoot
    v-bind="props.control.attrs"
    :class="[props.control.attrs.class, 'adapttable-ark-ui-density']"
    :name="name"
    orientation="horizontal"
    :model-value="props.control.value"
    @value-change="change"
  >
    <RadioGroupItem
      v-for="option in props.control.options"
      :key="option.value"
      :ref="(instance) => itemRef(option.value, instance)"
      :value="option.value"
      class="adapttable-ark-ui-button adapttable-ark-ui-density-option"
    >
      <RadioGroupItemControl class="adapttable-ark-ui-density-mark" />
      <RadioGroupItemText>{{ option.label }}</RadioGroupItemText>
      <RadioGroupItemHiddenInput />
    </RadioGroupItem>
  </RadioGroupRoot>
</template>

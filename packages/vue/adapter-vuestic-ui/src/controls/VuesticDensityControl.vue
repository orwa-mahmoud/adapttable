<script setup lang="ts">
import {
  type DensityChooserSlots,
  scheduleTick,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import {
  type ComponentPublicInstance,
  computed,
  onActivated,
  onMounted,
  onUpdated,
  shallowRef,
  useId,
} from "vue";
import { VaRadio } from "vuestic-ui";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  control: Parameters<DensityChooserSlots["Control"]>[0];
}>();
const active = useScopeActivity();
const name = `adapttable-density-${useId()}`;
const radio = shallowRef<ComponentPublicInstance>();
/**
 * Vuestic UI draws the choices as native radios and keeps fall-through
 * attributes on the element around its own radio group, which renders on the
 * server too. That element is the table's radio group: it carries the part,
 * the class, the accessible name and the direction; the kit's inner group is
 * presentation only, so a screen reader hears one group.
 */
const host = (): Element | null => {
  const element: unknown = radio.value?.$el;
  return typeof Element !== "undefined" && element instanceof Element
    ? element
    : null;
};
/**
 * Each radio carries its choice as its value, where Vuestic UI gives it its
 * checked state, and shows the density the binding holds: a native radio checks
 * itself before the host answers, so a rejected choice is put back.
 */
function reconcile(): void {
  const owner = host();
  if (!owner) return;
  owner
    .querySelector('.va-radio[role="radiogroup"]')
    ?.setAttribute("role", "presentation");
  owner
    .querySelectorAll<HTMLInputElement>('input[type="radio"]')
    .forEach((radio, index) => {
      const option = props.control.options[index];
      if (!option) return;
      if (radio.value !== option.value) radio.value = option.value;
      radio.checked = option.value === props.control.value;
    });
}
onMounted(reconcile);
onUpdated(reconcile);
onActivated(reconcile);
function change(value: unknown): void {
  if (active.value && (value === "compact" || value === "comfortable"))
    props.control.onChange(value);
  scheduleTick(() => {
    if (active.value) reconcile();
  });
}
/** Vuestic UI's radio props and listeners, which its types only partly declare. */
const bindings = computed((): Record<string, unknown> => ({
  ...props.control.attrs,
  role: "radiogroup",
  modelValue: props.control.value,
  options: props.control.options.map((option) => ({ ...option })),
  textBy: "label",
  valueBy: "value",
  name,
  "onUpdate:modelValue": change,
}));
</script>

<template>
  <VaRadio ref="radio" v-bind="bindings" />
</template>

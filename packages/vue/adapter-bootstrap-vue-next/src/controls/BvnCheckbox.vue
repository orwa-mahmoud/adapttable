<script setup lang="ts">
import {
  scheduleTick,
  useElementRef,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { BFormCheckbox } from "bootstrap-vue-next";
import {
  type ComponentPublicInstance,
  computed,
  normalizeClass,
  shallowRef,
  useAttrs,
  watch,
} from "vue";

defineOptions({ inheritAttrs: false });
const {
  indeterminate = false,
  disabled = false,
  readonly = false,
  labelVisible = false,
  inputRef = undefined,
  ...props
} = defineProps<{
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  label: string;
  labelVisible?: boolean;
  inputRef?: (element: HTMLInputElement | null) => void;
}>();
const emit = defineEmits<{ change: [checked: boolean] }>();
const attrs = useAttrs();
/**
 * BootstrapVue Next puts a class on its wrapper and every other attribute on
 * the input. The class goes to the input too, so a part name and its class
 * name stay on one element.
 */
const fieldAttrs = () => ({
  ...Object.fromEntries(
    Object.entries(attrs).filter(([name]) => name !== "class")
  ),
  // A native checkbox shows its mixed state only once a script sets it; the
  // attribute names it from the first server render on.
  "aria-checked": indeterminate ? "mixed" : undefined,
});
const fieldClass = () => normalizeClass(attrs.class);
const active = useScopeActivity();
let ownerGeneration = 0;
const control = shallowRef<ComponentPublicInstance>();
const input = computed((): HTMLInputElement | null => {
  const host: unknown = control.value?.$el;
  if (host == null) return null;
  if (!(host instanceof HTMLElement))
    throw new Error(
      "AdaptTable: BootstrapVue Next checkbox must render its form-check host."
    );
  const field = host.querySelector<HTMLInputElement>('input[type="checkbox"]');
  if (!field)
    throw new Error(
      "AdaptTable: BootstrapVue Next checkbox host must own an input."
    );
  return field;
});
useElementRef(
  () => input.value,
  () => inputRef
);
function reconcile(
  field = input.value,
  owner = inputRef,
  generation = ownerGeneration
): void {
  // A replacement control or activity session owns its own reconciliation.
  scheduleTick(() => {
    if (
      !field ||
      !active.value ||
      generation !== ownerGeneration ||
      input.value !== field ||
      inputRef !== owner ||
      !field.isConnected
    )
      return;
    field.checked = props.checked;
    field.indeterminate = indeterminate;
  });
}
watch(
  [active, input, () => inputRef],
  () => {
    ownerGeneration += 1;
    if (active.value) reconcile();
  },
  { flush: "sync" }
);
// A native checkbox toggles itself on activation, so the native properties
// follow the controlled values here.
watch([() => props.checked, () => indeterminate], () => {
  if (active.value) reconcile();
});
function requestChange(value: unknown): void {
  if (!active.value || disabled || readonly || typeof value !== "boolean")
    return;
  const field = input.value;
  const owner = inputRef;
  const generation = ownerGeneration;
  emit("change", value);
  // Let native activation finish before reconciling the controlled state.
  reconcile(field, owner, generation);
}
/**
 * BootstrapVue Next clears its mixed state on a change unless a listener owns
 * it. The host owns it here: listening keeps the kit from repainting the
 * field, and the reconcile after the change paints the host's value.
 */
function keepHostMixedState(): void {
  // The host's next render decides the mixed state.
}
defineExpose({ input, focus: () => input.value?.focus() });
</script>

<template>
  <BFormCheckbox
    ref="control"
    v-bind="fieldAttrs()"
    :input-class="fieldClass()"
    :model-value="props.checked"
    :value="true"
    :unchecked-value="false"
    :indeterminate="indeterminate"
    :disabled="disabled || readonly"
    @update:model-value="requestChange"
    @update:indeterminate="keepHostMixedState"
  >
    <span :class="{ 'visually-hidden': !labelVisible }">{{ props.label }}</span>
  </BFormCheckbox>
</template>

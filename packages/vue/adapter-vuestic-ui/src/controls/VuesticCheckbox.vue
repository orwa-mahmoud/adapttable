<script setup lang="ts">
import {
  isComposingKey,
  scheduleTick,
  useElementRef,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import {
  type ComponentPublicInstance,
  computed,
  onActivated,
  onMounted,
  onUpdated,
  shallowRef,
  useAttrs,
  watch,
} from "vue";
import { VaCheckbox } from "vuestic-ui";

import { splitHostAttrs, useNativeAttrs } from "./nativeAttrs";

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
const active = useScopeActivity();
const control = shallowRef<ComponentPublicInstance>();
const input = computed((): HTMLInputElement | null => {
  const host: unknown = control.value?.$el;
  if (host == null) return null;
  // The server renders no element, and has no `Element` to test against.
  if (typeof Element === "undefined") return null;
  const field =
    host instanceof Element
      ? host.querySelector<HTMLInputElement>('input[type="checkbox"]')
      : null;
  if (!field)
    throw new Error("AdaptTable: Vuestic UI checkbox must render its input.");
  return field;
});
useElementRef(
  () => input.value,
  () => inputRef
);
/** The kit gives `id` and `name` to its input itself, so its label keeps pointing at it. */
function isHostAttr(name: string): boolean {
  return name.startsWith("data-") || name === "id" || name === "name";
}
const split = computed(() => splitHostAttrs(attrs));
/** Parts and classes belong to the checkbox host; names and keys to its input. */
const hostAttrs = computed(() => {
  const host: Record<string, unknown> = { ...split.value.host };
  for (const [name, value] of Object.entries(split.value.control))
    if (isHostAttr(name)) host[name] = value;
  return host;
});
/**
 * The table takes the box's activation itself. Vuestic UI stops a click on its
 * native input, so a screen reader that activates the focused box with a click
 * would change nothing; and a click on its label reaches the input a second
 * time. One click on the input, the square or the label is one request, and
 * Space or Enter on the focused box is one request, with no click on key-up.
 */
const clicked = (event: MouseEvent) => {
  event.stopPropagation();
  // The label would pass its click on to the input as a second activation.
  if (event.target !== input.value) event.preventDefault();
  requestChange();
};
const keyed = (event: KeyboardEvent) => {
  if (event.key !== " " && event.key !== "Enter") return;
  if (isComposingKey(event) || event.altKey || event.ctrlKey || event.metaKey)
    return;
  event.preventDefault();
  event.stopPropagation();
  requestChange();
};
// The kit's input is a checkbox already. `type` stays its own: an attribute
// this hook wrote is taken back when the box leaves, and an input without a
// type is a text field for as long as a leaving row is still on screen.
useNativeAttrs(
  () => input.value,
  () =>
    Object.fromEntries(
      Object.entries(split.value.control).filter(
        ([name]) => name !== "type" && !isHostAttr(name)
      )
    )
);
/**
 * Vuestic UI reports a mixed box as `aria-checked="true"` and marks the native
 * input indeterminate from its mode, not its state. The native properties and
 * the spoken state follow the controlled values here.
 */
function reconcile(field = input.value): void {
  if (!field) return;
  // Only what differs is written: this runs after every update of the box.
  if (field.checked !== props.checked) field.checked = props.checked;
  if (field.indeterminate !== indeterminate)
    field.indeterminate = indeterminate;
  const spoken = indeterminate ? "mixed" : String(props.checked);
  if (field.getAttribute("aria-checked") !== spoken)
    field.setAttribute("aria-checked", spoken);
}
onMounted(() => reconcile());
onUpdated(() => reconcile());
// A cached control that comes back shows the values it holds now.
onActivated(() => reconcile());
/** A replacement input, ref owner or activity session owns its own repaint. */
let ownerGeneration = 0;
watch(
  [active, input, () => inputRef],
  () => {
    ownerGeneration += 1;
  },
  { flush: "sync" }
);
function requestChange(): void {
  if (!active.value || disabled || readonly) return;
  // A mixed box checks, as a native tri-state checkbox does.
  const field = input.value;
  const owner = inputRef;
  const generation = ownerGeneration;
  emit("change", indeterminate ? true : !props.checked);
  // The native box toggles before the host answers; a rejected change, which
  // re-renders nothing, is put back to the value the binding holds.
  scheduleTick(() => {
    if (
      !field?.isConnected ||
      !active.value ||
      generation !== ownerGeneration ||
      input.value !== field ||
      inputRef !== owner
    )
      return;
    reconcile(field);
  });
}
/** Vuestic UI's checkbox props and listeners, which its types only partly declare. */
const bindings = computed((): Record<string, unknown> => ({
  ...hostAttrs.value,
  class: ["adapttable-vuestic-ui-checkbox", hostAttrs.value.class],
  onClickCapture: clicked,
  onKeydownCapture: keyed,
  modelValue: indeterminate ? null : props.checked,
  indeterminate,
  indeterminateValue: null,
  disabled,
  readonly,
  ariaLabel: props.label,
  label: labelVisible ? props.label : "",
  "onUpdate:modelValue": requestChange,
}));
defineExpose({ input, focus: () => input.value?.focus() });
</script>

<template>
  <VaCheckbox ref="control" v-bind="bindings" />
</template>

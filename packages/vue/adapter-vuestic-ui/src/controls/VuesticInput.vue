<script setup lang="ts">
import { scheduleTick, useElementRef } from "@adapttable/vue/adapter";
import {
  type ComponentPublicInstance,
  computed,
  type CSSProperties,
  shallowRef,
  useAttrs,
} from "vue";
import { VaInput, VaTextarea } from "vuestic-ui";

import { useNativeAttrs } from "./nativeAttrs";

defineOptions({ inheritAttrs: false });
const {
  type = "text",
  disabled = false,
  inputStyle = undefined,
  inputRef = undefined,
  inputClass = undefined,
  ...props
} = defineProps<{
  value: string;
  type?:
    | "text"
    | "search"
    | "number"
    | "date"
    | "datetime-local"
    | "time"
    | "email"
    | "url"
    | "tel"
    | "textarea";
  disabled?: boolean;
  inputStyle?: CSSProperties;
  inputRef?: (element: HTMLInputElement | HTMLTextAreaElement | null) => void;
  /** A class for the native field, beside the one the wrapper takes. */
  inputClass?: string;
}>();
defineSlots<{
  /** Drawn inside the field, before the text, by Vuestic UI's own slot. */
  prependInner?: () => unknown;
}>();
const emit = defineEmits<{ change: [value: string] }>();
const attrs = useAttrs();
const control = shallowRef<ComponentPublicInstance>();
/** The native field inside Vuestic UI's input wrapper. */
const input = computed((): HTMLInputElement | HTMLTextAreaElement | null => {
  const host: unknown = control.value?.$el;
  // The server renders no element, and has no `Element` to test against.
  if (typeof Element === "undefined" || !(host instanceof Element)) return null;
  return host.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    "input, textarea"
  );
});
/** Vuestic UI owns these as props; everything else belongs on the native field. */
const KIT_PROPS = new Set([
  "placeholder",
  "readonly",
  "name",
  "autocomplete",
  "inputmode",
  "pattern",
  "tabindex",
]);
function text(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}
/**
 * Vuestic UI's text input names its field through `inputAriaLabel`, which
 * otherwise names every field "Input field"; its textarea names the field only
 * from a visible `label`, so a textarea's name goes on the native field.
 */
const kitNamesField = type !== "textarea";
/**
 * The wrapper takes the class and the style; the kit's own props keep their
 * names.
 */
const hostAttrs = computed((): Record<string, unknown> => {
  const host: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(attrs))
    if (name === "class" || KIT_PROPS.has(name)) host[name] = value;
  return {
    ...host,
    style: [attrs.style, inputStyle],
    // Vuestic UI's text input takes the native field's class as a prop.
    ...(kitNamesField && inputClass ? { inputClass } : {}),
    ...(kitNamesField
      ? {
          inputAriaLabel: text(attrs["aria-label"]) ?? "",
          inputAriaLabelledby: text(attrs["aria-labelledby"]),
        }
      : {}),
    modelValue: props.value,
    disabled,
    "onUpdate:modelValue": change,
  };
});
const apply = useNativeAttrs(
  () => input.value,
  () => {
    const native: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(attrs))
      if (
        name !== "class" &&
        name !== "style" &&
        !(
          kitNamesField &&
          (name === "aria-label" || name === "aria-labelledby")
        ) &&
        !KIT_PROPS.has(name)
      )
        native[name] = value;
    return native;
  }
);
/**
 * The host owns the value. Vuestic UI leaves a rejected edit showing in the
 * field, so the field is set back to the value the host still holds once the
 * host has had its chance to accept the change.
 */
function change(value: unknown): void {
  // Vuestic UI reports a number field's value as a number.
  emit(
    "change",
    typeof value === "string" || typeof value === "number" ? String(value) : ""
  );
  scheduleTick(() => {
    const field = input.value;
    if (field && field.value !== props.value) field.value = props.value;
    apply();
  });
}
useElementRef(
  () => input.value,
  () => inputRef
);
/**
 * The native field takes its part and its name as soon as the kit's control
 * is in place, before anything that looks the field up after this render.
 */
function setControl(instance: unknown): void {
  control.value =
    instance !== null && typeof instance === "object" && "$el" in instance
      ? (instance as ComponentPublicInstance)
      : undefined;
  if (control.value) apply();
}
defineExpose({ input, focus: () => input.value?.focus() });
</script>

<template>
  <VaTextarea v-if="type === 'textarea'" :ref="setControl" v-bind="hostAttrs" />
  <VaInput v-else :ref="setControl" v-bind="hostAttrs" :type="type">
    <template v-if="$slots.prependInner" #prependInner>
      <slot name="prependInner" />
    </template>
  </VaInput>
</template>

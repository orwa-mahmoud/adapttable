<script setup lang="ts">
import type { Attrs, ElementRef } from "@adapttable/vue";
import { isDangerColor } from "@adapttable/vue/adapter";
import { QBtn } from "quasar";
import { computed, shallowRef } from "vue";

import { quasarAttrs, useQuasarControlRef } from "./controlAttrs";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  attrs: Attrs;
  label?: string;
  focusRef?: ElementRef<HTMLButtonElement>;
}>();
const button = shallowRef<InstanceType<typeof QBtn> | null>(null);
const attrs = computed(() => quasarAttrs(props.attrs));
const current = computed(() => props.attrs["aria-current"] === "page");
const color = computed(() => {
  if (current.value) return "primary";
  return isDangerColor(String(props.attrs["data-color"]))
    ? "negative"
    : undefined;
});
useQuasarControlRef(
  () => {
    if (!button.value) return null;
    const element: unknown = button.value.$el;
    return element instanceof HTMLButtonElement ? element : null;
  },
  () => props.attrs,
  () => props.focusRef
);
</script>

<template>
  <QBtn
    ref="button"
    type="button"
    v-bind="attrs"
    :label="label"
    :flat="!current"
    :unelevated="current"
    :color="color"
    no-caps
  >
    <slot />
  </QBtn>
</template>

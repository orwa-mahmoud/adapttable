<script setup lang="ts">
import type { Attrs, ElementRef } from "@adapttable/vue";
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
    :color="current ? 'primary' : undefined"
    no-caps
  >
    <slot />
  </QBtn>
</template>

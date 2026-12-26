<script setup lang="ts">
import { isDangerColor } from "@adapttable/vue/adapter";
import {
  type ButtonHTMLAttributes,
  computed,
  shallowRef,
  type VNodeChild,
} from "vue";
import { VBtn } from "vuetify/components/VBtn";

import { controlAttrs, useControlRef } from "./controlRef";

defineOptions({ inheritAttrs: false });
const props = defineProps<{
  readonly attrs: Readonly<Record<string, unknown>>;
  readonly content: VNodeChild;
}>();
const button = shallowRef<InstanceType<typeof VBtn> | null>(null);
const defaults = { type: "button" } satisfies ButtonHTMLAttributes;
const attrs = computed(() => ({ ...defaults, ...controlAttrs(props.attrs) }));
const current = computed(() => props.attrs["aria-current"] === "page");
const color = computed(() => {
  if (current.value) return "primary";
  return isDangerColor(String(props.attrs["data-color"])) ? "error" : undefined;
});
useControlRef(
  () => {
    const element: unknown = button.value?.$el;
    if (!element) return undefined;
    return element instanceof HTMLElement ? element : undefined;
  },
  () => props.attrs
);
const Content = () => props.content;
</script>

<template>
  <VBtn
    ref="button"
    :variant="current ? 'tonal' : 'text'"
    :color="color"
    size="small"
    v-bind="attrs"
  >
    <Content />
  </VBtn>
</template>

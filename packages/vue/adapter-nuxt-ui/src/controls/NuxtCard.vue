<script setup lang="ts">
import type { Attrs, ElementRef } from "@adapttable/vue";
import { toVueAttrs, useElementRef } from "@adapttable/vue/adapter";
import UCard from "@nuxt/ui/components/Card.vue";
import { computed, shallowRef } from "vue";

import { useNuxtDensity } from "../densityContext";
import { withoutAttrs } from "./attrs";

defineOptions({ inheritAttrs: false });
const props = defineProps<{ attrs: Attrs; stretchBody?: boolean }>();
const card = shallowRef<{ $el: unknown } | null>(null);
const density = useNuxtDensity();
const cardUi = computed(() => ({
  body: [
    density.value === "compact" ? "p-3 sm:p-3" : "",
    props.stretchBody ? "flex min-h-0 flex-1 flex-col" : "",
  ].join(" "),
}));
const attrs = computed(() => toVueAttrs(withoutAttrs(props.attrs, ["ref"])));
function owner(): ElementRef<HTMLElement> | undefined {
  const ref = props.attrs.ref;
  return typeof ref === "function"
    ? (ref as ElementRef<HTMLElement>)
    : undefined;
}
useElementRef(
  () =>
    typeof HTMLElement !== "undefined" &&
    card.value?.$el instanceof HTMLElement &&
    card.value.$el.tagName === "ARTICLE"
      ? card.value.$el
      : null,
  owner
);
</script>

<template>
  <UCard ref="card" as="article" variant="outline" v-bind="attrs" :ui="cardUi">
    <template v-if="$slots.header" #header><slot name="header" /></template>
    <slot />
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </UCard>
</template>

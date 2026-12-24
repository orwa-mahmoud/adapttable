<script setup lang="ts">
import {
  type FilterPanelSurfaceProps,
  useElementClass,
  useElementRef,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { computed, shallowRef } from "vue";
import { VCard } from "vuetify/components/VCard";
import { VDialog } from "vuetify/components/VDialog";
import { VLocaleProvider } from "vuetify/components/VLocaleProvider";

import { useClassNames } from "../classNamesContext";

/**
 * The filter drawer is Vuetify's dialog placed at the end edge: Vuetify
 * draws the scrim, places and sizes the panel, traps focus and decides which
 * press counts as outside.
 */
defineOptions({ inheritAttrs: false });
const props = defineProps<FilterPanelSurfaceProps>();
const active = useScopeActivity();
const names = useClassNames();
const dialog = shallowRef<InstanceType<typeof VDialog> | null>(null);
const panelAttrs = computed(() => ({
  dir: props.dir,
}));
const dialogAttrs = computed(() => ({
  "aria-label": props.label,
  dir: props.dir,
  onKeydown: keydown,
  "onClick:outside": outside,
}));
/** Vuetify's scrim, the element it exposes, is the drawer's backdrop part. */
function scrim(): HTMLElement | null {
  const element: unknown = dialog.value?.scrimEl;
  // The server renders without elements, and without their classes.
  return element && element instanceof HTMLElement ? element : null;
}
let marked: HTMLElement | null = null;
function markBackdrop(element: HTMLElement | null): void {
  marked?.removeAttribute("data-adapttable-part");
  marked = element;
  element?.setAttribute("data-adapttable-part", "filters-backdrop");
}
useElementRef(scrim, () => markBackdrop);
useElementClass(scrim, () => names.value.filtersBackdrop);
function keydown(event: KeyboardEvent): void {
  if (
    active.value &&
    props.open &&
    event.key === "Escape" &&
    !event.defaultPrevented
  ) {
    event.preventDefault();
    event.stopPropagation();
    props.onClose("escape");
  }
}
/** A press and release on the scrim, with nothing open above the drawer. */
function outside(): void {
  if (active.value && props.open) props.onClose("outside");
}
function update(open: boolean): void {
  if (active.value && props.open && !open) props.onClose("outside");
}
const Content = () => props.children;
</script>

<template>
  <VLocaleProvider :rtl="dir === 'rtl'">
    <VDialog
      v-if="active"
      ref="dialog"
      :model-value="open"
      :activator="anchor ?? undefined"
      :attach="container ?? false"
      :open-on-click="false"
      :retain-focus="true"
      persistent
      no-click-animation
      location="end"
      width="440"
      max-width="100%"
      height="100%"
      max-height="100%"
      :transition="
        dir === 'rtl' ? 'slide-x-transition' : 'slide-x-reverse-transition'
      "
      content-class="adapttable-vuetify-filter-drawer-overlay"
      v-bind="dialogAttrs"
      @update:model-value="update"
    >
      <VCard
        v-bind="panelAttrs"
        data-adapttable-part="filters-panel"
        :class="['adapttable-vuetify-filter-drawer', className]"
        rounded="0"
      >
        <Content />
      </VCard>
    </VDialog>
  </VLocaleProvider>
</template>

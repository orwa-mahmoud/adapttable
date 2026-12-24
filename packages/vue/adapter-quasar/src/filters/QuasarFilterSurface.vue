<script setup lang="ts">
import {
  type FilterPanelSurfaceProps,
  useDataTableClassNames,
  useElementClass,
  useElementRef,
  useScopeActivity,
} from "@adapttable/vue/adapter";
import { QCard, QCardSection, QDialog, QMenu } from "quasar";
import { computed, shallowRef, watch } from "vue";

/** See `rtlScrollbarGutter` in the Element Plus adapter: same gutter gap. */
function rtlScrollbarGutter(dir: string | undefined): string {
  const view = globalThis.document?.defaultView;
  if (dir !== "rtl" || !view) return "0px";
  const layout = view.document.documentElement.getBoundingClientRect().width;
  const gutter = view.innerWidth - layout;
  return `${Math.max(gutter, 0)}px`;
}

defineOptions({ inheritAttrs: false });
const props = defineProps<
  FilterPanelSurfaceProps & { modal: boolean; part?: string }
>();
const active = useScopeActivity();
// QMenu/QDialog own their public portal, positioning, dismissal and focus.
// Quasar does not offer a per-instance portal container; see the host setup notes.
const visible = computed(() => active.value && props.open);
const Content = () => props.children;
const drawerAttrs = computed(() => ({
  dir: props.dir,
  "data-adapttable-part": props.part ?? "filters-panel",
}));
const popoverAttrs = computed(() => ({
  role: "dialog",
  "aria-label": props.label,
  dir: props.dir,
  "data-adapttable-part": props.part ?? "filters-popover",
}));
const names = useDataTableClassNames();
const drawer = shallowRef<InstanceType<typeof QCard> | null>(null);
/** QDialog draws its own backdrop beside the drawer it holds. */
function backdrop(): HTMLElement | null {
  const card: unknown = drawer.value?.$el;
  // The server renders without elements, and without their classes.
  if (!card || !(card instanceof HTMLElement)) return null;
  return (
    card
      .closest(".q-dialog")
      ?.querySelector<HTMLElement>(".q-dialog__backdrop") ?? null
  );
}
let marked: HTMLElement | null = null;
function markBackdrop(element: HTMLElement | null): void {
  marked?.removeAttribute("data-adapttable-part");
  marked = element;
  element?.setAttribute("data-adapttable-part", "filters-backdrop");
}
useElementRef(backdrop, () => markBackdrop);
useElementClass(backdrop, () => names.value.filtersBackdrop);
const close = () => {
  if (active.value && props.open) props.onClose();
};
watch(visible, (open) => {
  const root = globalThis.document?.documentElement;
  if (!open || props.dir !== "rtl" || !root) return;
  // QMenu rewrites its own inline style while positioning, so the shift
  // lives in the stylesheet and only the length is set here.
  root.style.setProperty(
    "--adapttable-rtl-gutter",
    rtlScrollbarGutter(props.dir)
  );
});
</script>
<template>
  <QDialog
    v-if="modal"
    :model-value="visible"
    :position="dir === 'rtl' ? 'left' : 'right'"
    maximized
    :transition-duration="0"
    v-bind="{ 'aria-label': label }"
    @update:model-value="
      (value) => {
        if (!value) close();
      }
    "
  >
    <QCard
      ref="drawer"
      v-bind="drawerAttrs"
      :class="['adapttable-quasar-filter-drawer', className]"
    >
      <QCardSection><Content /></QCardSection>
    </QCard>
  </QDialog>
  <QMenu
    v-else
    :model-value="visible"
    :target="anchor ?? false"
    no-parent-event
    :anchor="dir === 'rtl' ? 'bottom right' : 'bottom left'"
    :self="dir === 'rtl' ? 'top right' : 'top left'"
    :transition-duration="0"
    v-bind="popoverAttrs"
    :class="['adapttable-quasar-filter-popover', className]"
    @update:model-value="
      (value) => {
        if (!value) close();
      }
    "
  >
    <QCard flat
      ><QCardSection><Content /></QCardSection
    ></QCard>
  </QMenu>
</template>

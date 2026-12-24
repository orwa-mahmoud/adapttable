<script setup lang="ts" generic="TRow">
import {
  type ColumnLayoutState,
  type DataTableHandle,
  type TableDensity,
} from "@adapttable/vue";
import {
  type DataTableProps,
  type DataTableSlots,
  DataTableSurfaceChrome,
  defaultConfirm,
  keepTableControls,
  keptAttrs,
  renderFeatureSlot,
  type TableChromeSlots,
  useDataTableShell,
} from "@adapttable/vue/adapter";
import { h, onBeforeUnmount, onBeforeUpdate, shallowRef, watch } from "vue";

import { provideClassNames } from "./classNamesContext";
import { nativeCheckbox } from "./nativeCheckbox";
import { nativeColumnGroupToggle } from "./nativeColumnGroupToggle";
import { nativeHierarchyControls } from "./nativeHierarchyControls";
import { NATIVE_GROUP_ROW } from "./nativeHierarchyControlSlots";
import { NativeRowActions } from "./NativeRowActions";
import { nativeSurfaceControls } from "./nativeSurfaceControls";

defineOptions({ inheritAttrs: false });
const {
  searchable = true,
  pager = true,
  forceMobile = undefined,
  urlSync = undefined,
  multiSort = undefined,
  fitColumns = undefined,
  collapsibleColumnGroups = undefined,
  scrollToTopOnChange = undefined,
  isLoading = undefined,
  isFetching = undefined,
  ...props
} = defineProps<DataTableProps<TRow>>();
const emit = defineEmits<{
  "update:columnLayout": [layout: ColumnLayoutState];
  "update:density": [density: TableDensity];
}>();
const slots = defineSlots<DataTableSlots<TRow>>();
const cardSlot = shallowRef(slots.card);
const footerSlot = shallowRef(slots.footer);
onBeforeUpdate(() => {
  cardSlot.value = slots.card;
  footerSlot.value = slots.footer;
});
const shell = useDataTableShell<TRow>(() => ({
  ...props,
  searchable,
  pager,
  forceMobile,
  urlSync,
  multiSort,
  fitColumns,
  collapsibleColumnGroups,
  scrollToTopOnChange,
  isLoading,
  isFetching,
  footer: footerSlot.value,
  confirm: props.confirm ?? defaultConfirm,
  onDensityChange: (density) => {
    props.onDensityChange?.(density);
    emit("update:density", density);
  },
  onColumnLayoutChange: (layout) => emit("update:columnLayout", layout),
}));
const { table } = shell;
const names = keptAttrs(() => props.classNames ?? {});
provideClassNames(() => names.value);
function controls(): TableChromeSlots<TRow> {
  return {
    SortButton: ({ attrs, content }) => h("button", attrs, [content]),
    SelectionCheckbox: (control) =>
      shell.table.isMobile.value
        ? h(
            "label",
            {
              style: {
                display: "inline-flex",
                minWidth: "44px",
                minHeight: "44px",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              },
            },
            [nativeCheckbox(control.attrs)]
          )
        : nativeCheckbox(control.attrs),
    ColumnGroupToggle: nativeColumnGroupToggle,
    ResizeHandle: ({ attrs }) => h("span", attrs),
    RowActions: ({ controls: actions }) =>
      h(NativeRowActions<TRow>, {
        controls: actions,
        layout: props.rowActionsLayout,
        label: table.labels.value.rowActionsMenu,
        classNames: names.value,
      }),
    ...nativeHierarchyControls<TRow>(),
    GroupRow: (props) => {
      if (!shell.slotFills.value.get(NATIVE_GROUP_ROW.id)?.length)
        throw new Error(
          "AdaptTable: native grouping rows require grouping() from @adapttable/vue-unstyled/grouping."
        );
      return renderFeatureSlot(NATIVE_GROUP_ROW, shell.slotFills.value, props);
    },
    card: cardSlot.value,
    cell: slots.cell,
    header: slots.header,
    headerActions: slots.headerActions,
    footer: slots.footer,
  };
}
/** One controls object while the host's slots stay the same. */
const tableControls = keepTableControls(controls, (kept) => [
  kept.card,
  kept.cell,
  kept.header,
  kept.headerActions,
  kept.footer,
]);
const rootElement = shallowRef<HTMLElement | null>(null);
const scrollElement = shallowRef<HTMLElement | null>(null);
const surface = {
  rootElement: () => rootElement.value,
  scrollElement: () => scrollElement.value,
};
watch([rootElement, scrollElement], () => shell.setSurface(surface), {
  immediate: true,
  flush: "sync",
});
onBeforeUnmount(() => {
  shell.setSurface(null);
});
defineExpose<DataTableHandle<TRow>>(shell.handle);
function setRootElement(element: HTMLElement | null): void {
  rootElement.value = element;
}
function setScrollElement(element: HTMLElement | null): void {
  scrollElement.value = element;
}
</script>

<template>
  <DataTableSurfaceChrome
    v-bind="$attrs"
    class="adapttable-vue-unstyled"
    :model="shell"
    :options="{
      ...props,
      searchable,
      classNames: names,
    }"
    :slots="nativeSurfaceControls(tableControls())"
    :content="slots"
    :root-ref="setRootElement"
    :scroll-ref="setScrollElement"
  />
</template>

<style>
.adapttable-vue-unstyled
  [data-adapttable-part="card-row"]:has(
    > [data-adapttable-part="card-label"]:empty
  ) {
  display: block;
}
.adapttable-vue-unstyled [data-adapttable-part="card-label"]:empty {
  display: none;
}
.adapttable-vue-unstyled
  [data-adapttable-part="card-row"]:has(
    > [data-adapttable-part="card-label"]:empty
  )
  > [data-adapttable-part="card-value"] {
  margin: 0;
  text-align: start;
  font-size: 1.05em;
  font-weight: 600;
}

.adapttable-vue-unstyled [data-adapttable-part="group-card"] > div:first-child {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.adapttable-vue-unstyled
  [data-adapttable-part="group-card"]
  [data-adapttable-part="group-aggregate"] {
  margin-inline-start: 0.375rem;
  font-variant-numeric: tabular-nums;
}

.adapttable-vue-unstyled
  [data-adapttable-part="group-row"]
  [data-adapttable-part="group-label"] {
  margin-inline-start: 0.5rem;
  font-weight: 600;
}
.adapttable-vue-unstyled
  [data-adapttable-part="group-row"]
  [data-adapttable-part="group-count"] {
  margin-inline-start: 0.375rem;
  font-size: 0.875em;
}

.adapttable-vue-unstyled [data-adapttable-part="chips"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  padding: 0.5rem 0;
  list-style: none;
  min-inline-size: 0;
}
.adapttable-vue-unstyled [data-adapttable-part="chip"] {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  max-inline-size: 100%;
  padding-inline-start: 0.625rem;
  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
  border-radius: 6px;
  background: color-mix(in srgb, currentColor 5%, transparent);
  color: inherit;
  font-size: 0.8125rem;
  overflow-wrap: anywhere;
}
.adapttable-vue-unstyled [data-adapttable-part="chip"]:last-child {
  padding-inline-start: 0;
  border: 0;
  background: transparent;
}
.adapttable-vue-unstyled [data-adapttable-part="chip-remove"] {
  flex: 0 0 auto;
  margin: 0;
  min-inline-size: 2rem;
  min-block-size: 2rem;
}
@media (max-width: 767px) {
  .adapttable-vue-unstyled [data-adapttable-part="chip-remove"] {
    min-inline-size: 44px;
    min-block-size: 44px;
  }
}

/* The title takes the card's width; only a field has a label beside it. */
.adapttable-vue-unstyled :not(dl) > [data-adapttable-part="card-row"] {
  display: block;
  min-inline-size: 0;
  font-size: 1rem;
  font-weight: 600;
}

/* Card fields: one to a line, the label beside its value. */
.adapttable-vue-unstyled dl:has(> [data-adapttable-part="card-row"]) {
  display: grid;
  gap: 0.5rem;
  margin: 0.75rem 0;
  min-inline-size: 0;
}
.adapttable-vue-unstyled dl > [data-adapttable-part="card-row"] {
  display: grid;
  grid-template-columns: minmax(6rem, 2fr) 3fr;
  align-items: baseline;
  gap: 0.5rem;
  min-inline-size: 0;
  padding: 0.625rem;
  border: 0;
  border-radius: 0.375rem;
  background: color-mix(in srgb, currentColor 4%, transparent);
  overflow-wrap: anywhere;
}
.adapttable-vue-unstyled
  dl
  > [data-adapttable-part="card-row"]:has(
    > [data-adapttable-part="card-label"]:empty
  ) {
  grid-column: 1 / -1;
  padding: 0;
  background: transparent;
  font-size: 1rem;
  font-weight: 600;
}
.adapttable-vue-unstyled
  dl
  > [data-adapttable-part="card-row"]
  > [data-adapttable-part="card-label"] {
  font-size: 0.75rem;
  line-height: 1.5;
  font-weight: 500;
}
.adapttable-vue-unstyled
  dl
  > [data-adapttable-part="card-row"]
  > [data-adapttable-part="card-value"] {
  display: block;
  min-inline-size: 0;
  margin: 0;
  text-align: start;
  overflow-wrap: anywhere;
}
.adapttable-vue-unstyled [data-adapttable-part="card-actions"] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-start: 0.75rem;
  padding-block-start: 0.75rem;
  border-block-start: 1px solid
    color-mix(in srgb, currentColor 15%, transparent);
}
.adapttable-vue-unstyled [data-adapttable-part="card"][data-selected] {
  outline: 2px solid currentColor;
  outline-offset: -2px;
}

.adapttable-vue-unstyled
  [data-adapttable-part="card"]
  [data-adapttable-part="action-button"],
.adapttable-vue-unstyled
  [data-adapttable-part="card"]
  [data-adapttable-part="row-actions-trigger"] {
  min-inline-size: 44px;
  min-block-size: 44px;
}
.adapttable-vue-unstyled
  :is([data-adapttable-part="card"], [data-adapttable-part="group-card"])
  :is(
    [data-adapttable-part="row-edit-begin"],
    [data-adapttable-part="row-edit-save"],
    [data-adapttable-part="row-edit-cancel"],
    [data-adapttable-part="expand-button"],
    [data-adapttable-part="tree-toggle"],
    [data-adapttable-part="row-reorder-up"],
    [data-adapttable-part="row-reorder-down"],
    [data-adapttable-part="group-toggle"],
    [data-adapttable-part="edit-cell-activate"]
  ) {
  min-width: 44px;
  min-height: 44px;
}
</style>

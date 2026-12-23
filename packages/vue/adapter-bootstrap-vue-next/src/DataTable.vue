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
  keepTableControls,
  keptAttrs,
  renderFeatureSlot,
  type TableChromeSlots,
  useDataTableShell,
  withKitEnvironment,
} from "@adapttable/vue/adapter";
import {
  getCurrentInstance,
  onBeforeUnmount,
  onBeforeUpdate,
  shallowRef,
  watch,
} from "vue";

import { useBvnConfirm } from "./bvnConfirm";
import {
  bvnColumnGroupToggle,
  bvnHierarchyControls,
} from "./bvnHierarchyControls";
import { BVN_GROUP_ROW } from "./bvnHierarchyControlSlots";
import { bvnSurfaceControls } from "./bvnSurfaceControls";
import { provideClassNames } from "./classNamesContext";
import { bvnButton } from "./controls/button";
import { bvnSelectionCheckbox } from "./controls/checkbox";
import { useBootstrapVueNextLibrary } from "./libraryEnvironment";
import { ROW_ACTIONS_CONTROL, rowActionsControlKey } from "./rowActionsSlot";

defineOptions({ inheritAttrs: false });
const {
  searchable = true,
  pager = true,
  forceMobile = undefined,
  urlSync = undefined,
  multiSort = undefined,
  fitColumns = undefined,
  collapsibleColumnGroups = undefined,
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
const rootElement = shallowRef<HTMLElement | null>(null);
const scrollElement = shallowRef<HTMLElement | null>(null);
const appContext = getCurrentInstance()?.appContext;
const kit = useBootstrapVueNextLibrary();
const confirmRequest = useBvnConfirm(() => ({
  active: shell.active.value,
  appContext,
  container: rootElement.value ?? undefined,
  dir: props.dir ?? kit.value.dir,
}));
const shell = useDataTableShell<TRow>(() =>
  withKitEnvironment(
    {
      ...props,
      searchable,
      pager,
      forceMobile,
      urlSync,
      multiSort,
      fitColumns,
      collapsibleColumnGroups,
      isLoading,
      isFetching,
      footer: footerSlot.value,
      confirm: props.confirm ?? confirmRequest,
      onDensityChange: (density: TableDensity) => {
        props.onDensityChange?.(density);
        emit("update:density", density);
      },
      onColumnLayoutChange: (layout: ColumnLayoutState) =>
        emit("update:columnLayout", layout),
    },
    kit.value
  )
);
const { table } = shell;
const names = keptAttrs(() => ({
  ...props.classNames,
  root: ["adapttable-bootstrap-vue-next", props.classNames?.root]
    .filter(Boolean)
    .join(" "),
  // Bootstrap's own table, so `--bs-table-*` and a host theme style the rows.
  table: ["table table-hover mb-0", props.classNames?.table]
    .filter(Boolean)
    .join(" "),
}));
provideClassNames(() => names.value);
function controls(): TableChromeSlots<TRow> {
  return {
    SortButton: ({ attrs, content }) => bvnButton(attrs, content),
    SelectionCheckbox: bvnSelectionCheckbox,
    ColumnGroupToggle: bvnColumnGroupToggle,
    ResizeHandle: ({ attrs }) => bvnButton(attrs, null),
    RowActions: ({ controls: actions }) => {
      if (!shell.slotFills.value.get(ROW_ACTIONS_CONTROL.id)?.length)
        throw new Error(
          "AdaptTable: BootstrapVue Next row actions require rowActions() or rowPinning() from @adapttable/bootstrap-vue-next."
        );
      return renderFeatureSlot(
        rowActionsControlKey<TRow>(),
        shell.slotFills.value,
        {
          controls: actions,
          layout: props.rowActionsLayout,
          label: table.labels.value.rowActionsMenu,
          classNames: names.value,
        }
      );
    },
    ...bvnHierarchyControls<TRow>(),
    GroupRow: (props) => {
      if (!shell.slotFills.value.get(BVN_GROUP_ROW.id)?.length)
        throw new Error(
          "AdaptTable: BootstrapVue Next grouping rows require grouping() from @adapttable/bootstrap-vue-next/grouping."
        );
      return renderFeatureSlot(BVN_GROUP_ROW, shell.slotFills.value, props);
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
    :model="shell"
    :options="{
      ...props,
      searchable,
      classNames: names,
    }"
    :slots="bvnSurfaceControls(tableControls())"
    :content="slots"
    :root-ref="setRootElement"
    :scroll-ref="setScrollElement"
  />
</template>

<style>
/*
 * Bootstrap's outlined secondary text (#6c757d) falls under 4.5:1 on a tinted
 * surface and on dark ones. The table's quiet buttons take the emphasis tone
 * of the same colour, which reads on every surface in both colour modes.
 */
.btn-outline-secondary[data-adapttable-part] {
  --bs-btn-color: var(--bs-secondary-text-emphasis);
}
/* Every colour, radius, font and shadow is one of Bootstrap's own `--bs-*`
 * variables, so a host theme and `data-bs-theme="dark"` restyle the table and
 * its overlays with the rest of the page. */
.adapttable-bootstrap-vue-next {
  color: var(--bs-body-color);
  background: var(--bs-body-bg);
  font-family: var(--bs-body-font-family);
  font-size: var(--bs-body-font-size);
  min-inline-size: 0;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="toolbar"],
.adapttable-bootstrap-vue-next [data-adapttable-part="footer"],
.adapttable-bootstrap-vue-next [data-adapttable-part="pager"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="toolbar"],
.adapttable-bootstrap-vue-next [data-adapttable-part="footer"] {
  padding: 1rem;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="scroll-box"] {
  min-inline-size: 0;
  overflow: auto;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="table"] {
  inline-size: 100%;
  border-collapse: separate;
  border-spacing: 0;
}

.adapttable-bootstrap-vue-next :is(th, td) {
  text-align: start;
}

/* Unspecified utility tracks must not absorb the data columns' spare width. */
:where(.adapttable-bootstrap-vue-next)
  :is(
    [data-adapttable-part="selection-header"],
    [data-adapttable-part="selection-cell"]
  ) {
  inline-size: 1%;
  white-space: nowrap;
}

:where(.adapttable-bootstrap-vue-next)
  [data-adapttable-part="footer"]
  > div:first-child {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
:where(.adapttable-bootstrap-vue-next)
  [data-adapttable-part="footer"]
  > div:first-child
  > span {
  flex-shrink: 0;
  white-space: nowrap;
}
:where(.adapttable-bootstrap-vue-next) [data-adapttable-part="rows-per-page"] {
  flex: 0 0 5rem;
  inline-size: 5rem;
}

.adapttable-bootstrap-vue-next th {
  --bs-table-bg: var(--bs-tertiary-bg);
  --bs-table-color: var(--bs-secondary-color);
  font-weight: 600;
}

/* Pinned cells stick over the cells scrolling beneath them, so they paint the
 * table surface; Bootstrap's hover accent is drawn over it. */
.adapttable-bootstrap-vue-next tbody td[data-pinned] {
  background-color: var(--bs-body-bg);
}

.adapttable-bootstrap-vue-next [data-adapttable-part="sort-button"] {
  border: 0;
  padding: 0;
  height: auto;
  background: transparent;
  font-weight: inherit;
  color: inherit;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="cards"] {
  display: grid;
  gap: 0.75rem;
  padding: 0.75rem;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="card"] {
  padding: 1rem;
  border: 1px solid var(--bs-border-color);
  border-radius: var(--bs-border-radius);
  box-shadow: var(--bs-box-shadow-sm);
}

.adapttable-bootstrap-vue-next :is(button, input, select):focus-visible {
  outline: 2px solid var(--bs-primary);
  outline-offset: 2px;
}

@media (max-width: 40rem) {
  .adapttable-bootstrap-vue-next .btn {
    min-block-size: 2.75rem;
  }
  .adapttable-bootstrap-vue-next :is(.form-control, .form-select) {
    max-inline-size: 100%;
  }
}

/* A popover the table opens against one of its own buttons is a panel, not
 * a callout: it takes the width of its content and draws no arrow. */
.adapttable-bootstrap-vue-next-popover {
  --bs-popover-max-width: calc(100vw - 1rem);
}
.adapttable-bootstrap-vue-next-popover > .popover-arrow {
  display: none;
}

.adapttable-bootstrap-vue-next-icon {
  display: inline-flex;
  align-items: center;
  line-height: 1;
}

/* The context menu anchors to an empty button fixed at the pointer. */
.adapttable-bootstrap-vue-next-context-anchor {
  position: fixed;
  opacity: 0;
}
.adapttable-bootstrap-vue-next-context-anchor::after {
  display: none;
}

.adapttable-bootstrap-vue-next-filter-popover .card {
  overflow: visible;
  border: 0;
}

.adapttable-bootstrap-vue-next-drawer-body {
  min-block-size: 100%;
  padding: 1rem;
}

.adapttable-bootstrap-vue-next-filter-popover
  [data-adapttable-part="filters-body"],
.adapttable-bootstrap-vue-next-filter-drawer
  [data-adapttable-part="filters-body"],
.adapttable-bootstrap-vue-next [data-adapttable-part="filters-form"] {
  display: grid;
  gap: 0.75rem;
  min-inline-size: 0;
}

.adapttable-bootstrap-vue-next-filter-popover :is(.form-control, .form-select),
.adapttable-bootstrap-vue-next-filter-drawer :is(.form-control, .form-select),
.adapttable-bootstrap-vue-next
  [data-adapttable-part="filter-field"]
  :is(.form-control, .form-select) {
  min-inline-size: 0;
  inline-size: 100%;
}

.adapttable-bootstrap-vue-next-filter-popover
  [data-adapttable-part="filters-header"],
.adapttable-bootstrap-vue-next-filter-drawer
  [data-adapttable-part="filters-header"],
.adapttable-bootstrap-vue-next-filter-popover
  [data-adapttable-part="filters-footer"],
.adapttable-bootstrap-vue-next-filter-drawer
  [data-adapttable-part="filters-footer"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding-block: 0.5rem;
}

.adapttable-bootstrap-vue-next-checklist-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-inline-size: 0;
}

.adapttable-bootstrap-vue-next-table {
  overflow: visible;
  background: var(--bs-body-bg);
  border-color: var(--bs-border-color);
}

.adapttable-bootstrap-vue-next-mobile-card[data-adapttable-part="card"] {
  padding: 0;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="card-row"] {
  display: grid;
  grid-template-columns: minmax(6rem, 2fr) minmax(0, 3fr);
  align-items: start;
  gap: 0.75rem;
  padding-block: 0.5rem;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="card-label"] {
  color: var(--bs-secondary-color);
  font-weight: 500;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="card-value"] {
  margin: 0;
  overflow-wrap: anywhere;
  min-inline-size: 0;
}

.adapttable-bootstrap-vue-next
  [data-adapttable-part="card-value"]
  [data-adapttable-part="edit-cell-activate"] {
  max-inline-size: 100%;
  height: auto;
  min-block-size: 2rem;
  white-space: normal;
}

/* The search icon sits inside the field, as every kit draws it, and the
 * field pushes the toolbar controls to the end of the row. */
.adapttable-bootstrap-vue-next [data-adapttable-part="search-field"] {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1 1 14rem;
  max-inline-size: 28rem;
  min-inline-size: 0;
  margin-inline-end: auto;
}
.adapttable-bootstrap-vue-next [data-adapttable-part="search-icon"] {
  position: absolute;
  inset-inline-start: 0.625rem;
  z-index: 1;
  color: var(--bs-tertiary-color);
  pointer-events: none;
}
.adapttable-bootstrap-vue-next
  [data-adapttable-part="search-field"]
  .form-control {
  padding-inline-start: 2rem;
}

.adapttable-bootstrap-vue-next[data-density="compact"]
  [data-adapttable-part="table"]
  :is(th, td) {
  padding-block: 0.25rem;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="resize-handle"] {
  padding: 0;
  inline-size: 0.5rem;
  min-inline-size: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  cursor: col-resize;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="group-cell"] > span,
.adapttable-bootstrap-vue-next
  [data-adapttable-part="group-card"]
  > div:first-child {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.adapttable-bootstrap-vue-next
  :is(
    [data-adapttable-part="group-card"],
    [data-adapttable-part="group-footer-card"],
    [data-adapttable-part="group-more-card"]
  ) {
  padding: 0.75rem;
  border: 1px solid var(--bs-border-color);
  border-radius: var(--bs-border-radius);
  background: var(--bs-tertiary-bg);
}

.adapttable-bootstrap-vue-next [data-adapttable-part="group-label"] {
  font-weight: 600;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="group-count"] {
  color: var(--bs-secondary-color);
  font-size: 0.875em;
}

/* Pinned rows are named by core; match the family by prefix. */
.adapttable-bootstrap-vue-next
  [data-adapttable-part^="pinned-"]:not(
    [data-adapttable-part^="pinned-summary"]
  ) {
  background: var(--bs-body-bg);
}

.adapttable-bootstrap-vue-next [data-adapttable-part^="pinned-summary"] {
  background: var(--bs-tertiary-bg);
  font-weight: 600;
}

.adapttable-bootstrap-vue-next [data-adapttable-part^="pinned-"] > td {
  background: inherit;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="separator-cell"] {
  border-block-start: 1px solid var(--bs-border-color);
}

.adapttable-bootstrap-vue-next
  :is(
    .adapttable-bootstrap-vue-next-table,
    .adapttable-bootstrap-vue-next-card,
    .adapttable-bootstrap-vue-next-card-body
  ) {
  overflow: visible;
}
.adapttable-bootstrap-vue-next [data-adapttable-part="find-bar"] {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.5rem;
  border: 1px solid var(--bs-border-color);
  border-radius: var(--bs-border-radius);
  background: var(--bs-tertiary-bg);
}

.adapttable-bootstrap-vue-next
  [data-adapttable-part="find-bar"]
  > .adapttable-bootstrap-vue-next-find-input {
  flex: 1 1 12rem;
  min-width: 0;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="find-count"] {
  color: var(--bs-secondary-color);
  white-space: nowrap;
}
.adapttable-bootstrap-vue-next [data-adapttable-part="status-bar"],
.adapttable-bootstrap-vue-next [data-adapttable-part="selection-stats"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1rem;
  font-variant-numeric: tabular-nums;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="status-bar"] {
  padding-block: 0.5rem;
  border-block-start: 1px solid var(--bs-border-color);
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-item"] {
  display: grid;
  grid-template-columns: 2rem 2rem minmax(0, 1fr) 2rem 2rem;
  align-items: center;
  gap: 0.25rem;
  margin-block: 0.25rem;
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-grip"] {
  grid-column: 1;
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-visibility"] {
  grid-column: 2;
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-label"] {
  grid-column: 3;
  overflow-wrap: anywhere;
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-pin"] {
  grid-column: 4;
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-more"] {
  grid-column: 5;
}
.adapttable-bootstrap-vue-next-column-panel
  :is(
    [data-adapttable-part="column-menu-grip"],
    [data-adapttable-part="column-menu-visibility"],
    [data-adapttable-part="column-menu-pin"],
    [data-adapttable-part="column-menu-more"]
  ) {
  padding-inline: 0;
  margin-inline-start: 0;
  inline-size: 2rem;
  min-inline-size: 2rem;
  min-block-size: 2rem;
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-submenu"] {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0.5rem;
  border-radius: var(--bs-border-radius);
  background: var(--bs-tertiary-bg);
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-choice"] {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  width: 100%;
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-choice-select"] {
  flex: 1 1 9rem;
  min-width: 0;
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-header"] {
  margin-block-end: 0.5rem;
  font-weight: 600;
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-bulk"] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin-block: 0.5rem;
}
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-bulk-button"] {
  margin-inline-start: 0;
}
.adapttable-bootstrap-vue-next-column-panel
  :is(
    [data-adapttable-part="column-menu-label"][data-hidden],
    [data-adapttable-part="column-menu-grip"]
  ) {
  color: var(--bs-secondary-color);
}
.adapttable-bootstrap-vue-next-column-panel
  :is(
    [data-adapttable-part="column-rename-error"],
    [data-adapttable-part="header-rename-error"]
  ) {
  color: var(--bs-danger);
}
/* A pinned column's pin button fills with the primary colour. */
.adapttable-bootstrap-vue-next-column-panel
  [data-adapttable-part="column-menu-pin"][aria-pressed="true"] {
  border-color: var(--bs-primary);
  background-color: var(--bs-primary);
  color: var(--bs-white);
}
.adapttable-bootstrap-vue-next-column-panel [data-active] {
  color: var(--bs-primary);
  background: var(--bs-primary-bg-subtle);
  border-color: var(--bs-primary-border-subtle);
}
.adapttable-bootstrap-vue-next [data-adapttable-part="header-rename-error"] {
  color: var(--bs-danger);
}

/* An omitted mobile label leaves the value the full card width. */
.adapttable-bootstrap-vue-next
  [data-adapttable-part="card-row"]:has(
    > [data-adapttable-part="card-label"]:empty
  ) {
  display: block;
}
.adapttable-bootstrap-vue-next [data-adapttable-part="card-label"]:empty {
  display: none;
}
.adapttable-bootstrap-vue-next
  [data-adapttable-part="card-row"]:has(
    > [data-adapttable-part="card-label"]:empty
  )
  > [data-adapttable-part="card-value"] {
  margin: 0;
  text-align: start;
  font-size: 1.05em;
  font-weight: 600;
}

.adapttable-bootstrap-vue-next
  [data-adapttable-part="group-card"]
  > div:first-child {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.adapttable-bootstrap-vue-next
  [data-adapttable-part="group-card"]
  [data-adapttable-part="group-aggregate"] {
  margin-inline-start: 0.375rem;
  font-variant-numeric: tabular-nums;
}

.adapttable-bootstrap-vue-next
  [data-adapttable-part="group-row"]
  [data-adapttable-part="group-label"] {
  margin-inline-start: 0.5rem;
  font-weight: 600;
}
.adapttable-bootstrap-vue-next
  [data-adapttable-part="group-row"]
  [data-adapttable-part="group-count"] {
  margin-inline-start: 0.375rem;
  font-size: 0.875em;
}

.adapttable-bootstrap-vue-next [data-adapttable-part="chips"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  padding: 0.5rem 0;
  list-style: none;
  min-inline-size: 0;
}
.adapttable-bootstrap-vue-next [data-adapttable-part="chip"] {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  max-inline-size: 100%;
  padding-inline-start: 0.625rem;
  border: 1px solid var(--bs-primary-border-subtle);
  border-radius: 6px;
  background: var(--bs-primary-bg-subtle);
  color: var(--bs-primary);
  font-size: 0.8125rem;
  overflow-wrap: anywhere;
}
.adapttable-bootstrap-vue-next [data-adapttable-part="chip"]:last-child {
  padding-inline-start: 0;
  border: 0;
  background: transparent;
}
.adapttable-bootstrap-vue-next [data-adapttable-part="chip-remove"] {
  flex: 0 0 auto;
  margin: 0;
  min-inline-size: 2rem;
  min-block-size: 2rem;
}
@media (max-width: 767px) {
  .adapttable-bootstrap-vue-next [data-adapttable-part="chip-remove"] {
    min-inline-size: 44px;
    min-block-size: 44px;
  }
}

/* Card fields use the available card width, including embedded phone previews. */
.adapttable-bootstrap-vue-next dl:has(> [data-adapttable-part="card-row"]) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 7rem), 1fr));
  gap: 0.75rem;
  margin: 0.75rem 0;
  min-inline-size: 0;
}
.adapttable-bootstrap-vue-next dl > [data-adapttable-part="card-row"] {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.25rem;
  min-inline-size: 0;
  padding: 0.625rem;
  border: 0;
  border-radius: 0.375rem;
  background: var(--bs-tertiary-bg);
  overflow-wrap: anywhere;
}
.adapttable-bootstrap-vue-next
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
.adapttable-bootstrap-vue-next
  dl
  > [data-adapttable-part="card-row"]
  > [data-adapttable-part="card-label"] {
  color: inherit;
  font-size: 0.75rem;
  line-height: 1.5;
  font-weight: 500;
}
.adapttable-bootstrap-vue-next
  dl
  > [data-adapttable-part="card-row"]
  > [data-adapttable-part="card-value"] {
  display: block;
  min-inline-size: 0;
  margin: 0;
  overflow-wrap: anywhere;
}
.adapttable-bootstrap-vue-next [data-adapttable-part="card-actions"] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-start: 0.75rem;
  padding-block-start: 0.75rem;
  border-block-start: 1px solid
    color-mix(in srgb, currentColor 15%, transparent);
}
.adapttable-bootstrap-vue-next [data-adapttable-part="card"][data-selected] {
  outline: 2px solid var(--bs-primary);
  outline-offset: -2px;
}

.adapttable-bootstrap-vue-next
  [data-adapttable-part="card"]
  [data-adapttable-part="action-button"],
.adapttable-bootstrap-vue-next
  [data-adapttable-part="card"]
  [data-adapttable-part="row-actions-trigger"] {
  min-inline-size: 44px;
  min-block-size: 44px;
}
.adapttable-bootstrap-vue-next [data-adapttable-part="card"] .form-check {
  position: relative;
  min-width: 44px;
  min-height: 44px;
  justify-content: center;
}
/* The checkbox's own label covers that target, so a press anywhere in it
 * toggles the box. */
.adapttable-bootstrap-vue-next
  [data-adapttable-part="card"]
  .form-check
  > .form-check-label {
  position: absolute;
  inset: 0;
  cursor: pointer;
}
/* The box stays above its label, so a press on the box reaches the box. */
.adapttable-bootstrap-vue-next
  [data-adapttable-part="card"]
  .form-check
  > .form-check-input {
  position: relative;
  z-index: 1;
}
.adapttable-bootstrap-vue-next
  [data-adapttable-part="card"]
  :is(
    [data-adapttable-part="row-edit-begin"],
    [data-adapttable-part="row-edit-save"],
    [data-adapttable-part="row-edit-cancel"],
    [data-adapttable-part="expand-button"],
    [data-adapttable-part="tree-toggle"]
  ) {
  min-width: 44px;
  min-height: 44px;
}
</style>

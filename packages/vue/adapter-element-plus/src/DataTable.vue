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

import { provideClassNames } from "./classNamesContext";
import { elementButton } from "./controls/button";
import { elementSelectionCheckbox } from "./controls/checkbox";
import { useElementConfirm } from "./elementConfirm";
import {
  elementColumnGroupToggle,
  elementHierarchyControls,
} from "./elementHierarchyControls";
import { ELEMENT_GROUP_ROW } from "./elementHierarchyControlSlots";
import { elementSurfaceControls } from "./elementSurfaceControls";
import { useElementPlusLibrary } from "./libraryEnvironment";
import { elementCard } from "./presentation/ElementMobileCards";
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
const rootElement = shallowRef<HTMLElement | null>(null);
const scrollElement = shallowRef<HTMLElement | null>(null);
const appContext = getCurrentInstance()?.appContext;
const kit = useElementPlusLibrary(() => props.features);
const confirmRequest = useElementConfirm(() => ({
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
      scrollToTopOnChange,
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
  root: ["adapttable-element-plus", props.classNames?.root]
    .filter(Boolean)
    .join(" "),
}));
provideClassNames(() => names.value);
function controls(): TableChromeSlots<TRow> {
  return {
    SortButton: ({ attrs, content }) => elementButton(attrs, content),
    SelectionCheckbox: elementSelectionCheckbox,
    Card: elementCard,
    ColumnGroupToggle: elementColumnGroupToggle,
    ResizeHandle: ({ attrs }) => elementButton(attrs, null),
    RowActions: ({ controls: actions }) => {
      if (!shell.slotFills.value.get(ROW_ACTIONS_CONTROL.id)?.length)
        throw new Error(
          "AdaptTable: Element Plus row actions require rowActions() or rowPinning() from @adapttable/element-plus."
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
    ...elementHierarchyControls<TRow>(),
    GroupRow: (props) => {
      if (!shell.slotFills.value.get(ELEMENT_GROUP_ROW.id)?.length)
        throw new Error(
          "AdaptTable: Element Plus grouping rows require grouping() from @adapttable/element-plus/grouping."
        );
      return renderFeatureSlot(ELEMENT_GROUP_ROW, shell.slotFills.value, props);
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
    :slots="elementSurfaceControls(tableControls())"
    :content="slots"
    :root-ref="setRootElement"
    :scroll-ref="setScrollElement"
  />
</template>

<style>
.adapttable-element-plus {
  color: var(--el-text-color-primary);
  background: var(--el-bg-color);
  font-family: var(--el-font-family);
  font-size: var(--el-font-size-base);
  min-inline-size: 0;
}

.adapttable-element-plus .el-button + .el-button,
.adapttable-element-plus-card-body .el-button + .el-button {
  margin-inline: 0;
}

.adapttable-element-plus [data-adapttable-part="toolbar"],
.adapttable-element-plus [data-adapttable-part="footer"],
.adapttable-element-plus [data-adapttable-part="pager"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.adapttable-element-plus [data-adapttable-part="toolbar"],
.adapttable-element-plus [data-adapttable-part="footer"] {
  padding: 1rem;
}

/* The page buttons sit at the end of the line. */
.adapttable-element-plus [data-adapttable-part="pager"] {
  margin-inline-start: auto;
}

/* The selection bar lines up with the toolbar and keeps its actions apart. */
.adapttable-element-plus
  :is(
    [data-adapttable-part="bulk-bar"],
    [data-adapttable-part="select-all-banner"]
  ) {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.adapttable-element-plus [data-adapttable-part="bulk-bar"] {
  padding: 0.5rem 1rem;
}

.adapttable-element-plus [data-adapttable-part="scroll-box"] {
  min-inline-size: 0;
  overflow: auto;
}

.adapttable-element-plus [data-adapttable-part="table"] {
  inline-size: 100%;
  border-collapse: separate;
  border-spacing: 0;
}

.adapttable-element-plus :is(th, td) {
  padding: 0.75rem;
  text-align: start;
  border-block-end: 1px solid var(--el-border-color-lighter);
}

/* Unspecified utility tracks must not absorb the data columns' spare width. */
:where(.adapttable-element-plus)
  :is(
    [data-adapttable-part="selection-header"],
    [data-adapttable-part="selection-cell"]
  ) {
  inline-size: 1%;
  white-space: nowrap;
}

:where(.adapttable-element-plus)
  [data-adapttable-part="footer"]
  > div:first-child {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
:where(.adapttable-element-plus)
  [data-adapttable-part="footer"]
  > div:first-child
  > span {
  flex-shrink: 0;
  white-space: nowrap;
}
:where(.adapttable-element-plus) [data-adapttable-part="rows-per-page"] {
  flex: 0 0 5rem;
  inline-size: 5rem;
}

.adapttable-element-plus th {
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  font-weight: 600;
}

/* Pinned cells stick over the cells scrolling beneath them, so they paint the
 * table surface; a hovered row's tint still wins. */
.adapttable-element-plus tbody td[data-pinned] {
  background: var(--el-bg-color);
}

.adapttable-element-plus tbody tr:hover > td {
  background: var(--el-fill-color-light);
}

/* A selected row takes the colour Element Plus gives its current row. */
.adapttable-element-plus tbody tr[aria-selected="true"] > td {
  background: var(--el-color-primary-light-9);
}

/* Element Plus sets this gap on the left side only. */
.adapttable-element-plus .el-button .el-icon + span {
  margin-inline: 6px 0;
}

.adapttable-element-plus [data-adapttable-part="filter-header-trigger"] {
  margin-inline-start: 0.25rem;
}

.adapttable-element-plus [data-adapttable-part="sort-button"] {
  border: 0;
  padding: 0;
  height: auto;
  background: transparent;
  font-weight: inherit;
  color: inherit;
}

.adapttable-element-plus
  :is([data-adapttable-part="cards"], [data-adapttable-part="loading-cards"]) {
  display: grid;
  gap: 0.75rem;
  padding: 0.75rem;
}
.adapttable-element-plus
  [data-adapttable-part="loading-card"]
  [data-adapttable-part="loading-line"]
  + [data-adapttable-part="loading-line"] {
  margin-block-start: 0.5rem;
}

.adapttable-element-plus [data-adapttable-part="card"] {
  padding: 1rem;
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-base);
  box-shadow: var(--el-box-shadow-lighter);
}

@media (max-width: 40rem) {
  .adapttable-element-plus .el-button {
    min-block-size: 2.75rem;
  }
  .adapttable-element-plus .el-input,
  .adapttable-element-plus .el-select {
    max-inline-size: 100%;
  }
}

.adapttable-element-plus-visually-hidden {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

.adapttable-element-plus-filter-popover .el-card {
  overflow: visible;
  border: 0;
}

.adapttable-element-plus-filter-popover [data-adapttable-part="filters-body"],
.adapttable-element-plus [data-adapttable-part="filters-form"] {
  display: grid;
  gap: 0.75rem;
  min-inline-size: 0;
}

.adapttable-element-plus-filter-popover :is(.el-input, .el-select),
.adapttable-element-plus
  [data-adapttable-part="filter-field"]
  :is(.el-input, .el-select) {
  min-inline-size: 0;
  inline-size: 100%;
}

.adapttable-element-plus-filter-popover [data-adapttable-part="filters-header"],
.adapttable-element-plus-filter-popover [data-adapttable-part="filters-footer"],
.el-drawer[data-adapttable-part="filters-panel"]
  [data-adapttable-part="filters-header"],
.el-drawer[data-adapttable-part="filters-panel"]
  [data-adapttable-part="filters-footer"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding-block: 0.5rem;
}

.adapttable-element-plus-checklist-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-inline-size: 0;
}

.adapttable-element-plus-table {
  overflow: visible;
}

.adapttable-element-plus-mobile-card[data-adapttable-part="card"] {
  padding: 0;
}

.adapttable-element-plus
  [data-adapttable-part="card-value"]
  [data-adapttable-part="edit-cell-activate"] {
  max-inline-size: 100%;
  height: auto;
  min-block-size: 2.75rem;
  white-space: normal;
}

/* The field pushes the toolbar controls to the end of the row; its icon is
 * the input's own prefix. */
.adapttable-element-plus [data-adapttable-part="search-field"] {
  display: flex;
  align-items: center;
  flex: 1 1 14rem;
  max-inline-size: 28rem;
  min-inline-size: 0;
  margin-inline-end: auto;
}

.adapttable-element-plus[data-density="compact"] :is(th, td),
.adapttable-element-plus[data-density="compact"] :is(th, td).el-table__cell {
  padding-block: 4px;
}

.adapttable-element-plus [data-adapttable-part="resize-handle"] {
  padding: 0;
  inline-size: 0.5rem;
  min-inline-size: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  cursor: col-resize;
}

.adapttable-element-plus [data-adapttable-part="group-cell"] > span,
.adapttable-element-plus [data-adapttable-part="group-card"] > div:first-child {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.adapttable-element-plus
  :is(
    [data-adapttable-part="group-card"],
    [data-adapttable-part="group-footer-card"],
    [data-adapttable-part="group-more-card"]
  ) {
  padding: 0.75rem;
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-light);
}

.adapttable-element-plus [data-adapttable-part="group-label"] {
  font-weight: 600;
}

.adapttable-element-plus [data-adapttable-part="group-count"] {
  color: var(--el-text-color-secondary);
  font-size: var(--el-font-size-small);
}

.adapttable-element-plus
  :is(
    [data-adapttable-part="pinned-top"],
    [data-adapttable-part="pinned-bottom"]
  ) {
  background: var(--el-bg-color);
}

.adapttable-element-plus
  :is(
    [data-adapttable-part="pinned-summary-top"],
    [data-adapttable-part="pinned-summary-bottom"]
  ) {
  background: var(--el-fill-color-light);
  font-weight: 600;
}

.adapttable-element-plus
  :is(
    [data-adapttable-part="pinned-top"],
    [data-adapttable-part="pinned-bottom"],
    [data-adapttable-part="pinned-summary-top"],
    [data-adapttable-part="pinned-summary-bottom"]
  )
  > td {
  background: inherit;
}

.adapttable-element-plus [data-adapttable-part="separator-cell"] {
  border-block-start: 1px solid var(--el-border-color-light);
}

.adapttable-element-plus
  :is(
    .adapttable-element-plus-table,
    .adapttable-element-plus-card,
    .adapttable-element-plus-card-body
  ) {
  overflow: visible;
}
.adapttable-element-plus [data-adapttable-part="find-bar"] {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.5rem;
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-light);
}

.adapttable-element-plus
  [data-adapttable-part="find-bar"]
  > .adapttable-element-plus-find-input {
  flex: 1 1 12rem;
  min-width: 0;
}

.adapttable-element-plus [data-adapttable-part="find-count"] {
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}
.adapttable-element-plus [data-adapttable-part="status-bar"],
.adapttable-element-plus [data-adapttable-part="selection-stats"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1rem;
  font-variant-numeric: tabular-nums;
}

.adapttable-element-plus [data-adapttable-part="status-bar"] {
  padding-block: 0.5rem;
  border-block-start: 1px solid var(--el-border-color-light);
}
.adapttable-element-plus-column-panel
  [data-adapttable-part="column-menu-item"] {
  display: grid;
  grid-template-columns:
    var(--el-component-size) var(--el-component-size) minmax(0, 1fr)
    var(--el-component-size) var(--el-component-size);
  align-items: center;
  gap: 0.25rem;
  margin-block: 0.25rem;
}
.adapttable-element-plus-column-panel
  [data-adapttable-part="column-menu-grip"] {
  grid-column: 1;
}
.adapttable-element-plus-column-panel
  [data-adapttable-part="column-menu-visibility"] {
  grid-column: 2;
}
.adapttable-element-plus-column-panel
  [data-adapttable-part="column-menu-label"] {
  grid-column: 3;
  overflow-wrap: anywhere;
}
.adapttable-element-plus-column-panel [data-adapttable-part="column-menu-pin"] {
  grid-column: 4;
}
.adapttable-element-plus-column-panel
  [data-adapttable-part="column-menu-more"] {
  grid-column: 5;
}
.adapttable-element-plus-column-panel
  :is(
    [data-adapttable-part="column-menu-grip"],
    [data-adapttable-part="column-menu-visibility"],
    [data-adapttable-part="column-menu-pin"],
    [data-adapttable-part="column-menu-more"]
  ) {
  padding-inline: 0;
  margin-inline-start: 0;
  inline-size: var(--el-component-size);
  min-inline-size: var(--el-component-size);
  min-block-size: var(--el-component-size);
}
.adapttable-element-plus-column-panel
  [data-adapttable-part="column-menu-submenu"] {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0.5rem;
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-light);
}
.adapttable-element-plus-column-panel
  [data-adapttable-part="column-menu-choice"] {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  width: 100%;
}
.adapttable-element-plus-column-panel
  [data-adapttable-part="column-menu-choice-select"] {
  flex: 1 1 9rem;
  min-width: 0;
}
.adapttable-element-plus-column-panel
  [data-adapttable-part="column-menu-header"] {
  margin-block-end: 0.5rem;
  font-weight: 600;
}
.adapttable-element-plus-column-panel
  [data-adapttable-part="column-menu-bulk"] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin-block: 0.5rem;
}
.adapttable-element-plus-column-panel
  [data-adapttable-part="column-menu-bulk-button"] {
  margin-inline-start: 0;
}
.adapttable-element-plus-column-panel
  :is(
    [data-adapttable-part="column-menu-label"][data-hidden],
    [data-adapttable-part="column-menu-grip"]
  ) {
  color: var(--el-text-color-secondary);
}
.adapttable-element-plus-column-panel
  :is(
    [data-adapttable-part="column-rename-error"],
    [data-adapttable-part="header-rename-error"]
  ) {
  color: var(--el-color-danger);
}
.adapttable-element-plus-column-panel [data-active] {
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-5);
}
.adapttable-element-plus [data-adapttable-part="header-rename-error"] {
  color: var(--el-color-danger);
}

/* An omitted mobile label leaves the value the full card width. */
.adapttable-element-plus
  [data-adapttable-part="card-row"]:has(
    > [data-adapttable-part="card-label"]:empty
  ) {
  display: block;
  color: var(--el-text-color-secondary);
}
.adapttable-element-plus [data-adapttable-part="card-label"]:empty {
  display: none;
}

.adapttable-element-plus
  [data-adapttable-part="group-card"]
  [data-adapttable-part="group-aggregate"] {
  margin-inline-start: 0.375rem;
  font-variant-numeric: tabular-nums;
}

.adapttable-element-plus
  [data-adapttable-part="group-row"]
  [data-adapttable-part="group-label"] {
  margin-inline-start: 0.5rem;
  font-weight: 600;
}
.adapttable-element-plus
  [data-adapttable-part="group-row"]
  [data-adapttable-part="group-count"] {
  margin-inline-start: 0.375rem;
  font-size: 0.875em;
}

.adapttable-element-plus [data-adapttable-part="chips"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  padding: 0.5rem 0;
  list-style: none;
  min-inline-size: 0;
}
.adapttable-element-plus [data-adapttable-part="chip"] {
  display: inline-flex;
  max-inline-size: 100%;
}
.adapttable-element-plus [data-adapttable-part="chip"] > .el-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  max-inline-size: 100%;
  block-size: auto;
  margin: 0;
  padding-inline-end: 0;
  white-space: normal;
  overflow-wrap: anywhere;
}
.adapttable-element-plus [data-adapttable-part="chip-remove"] {
  flex: 0 0 auto;
  margin: 0;
  min-inline-size: 2rem;
  min-block-size: 2rem;
}
@media (max-width: 767px), (pointer: coarse) {
  .adapttable-element-plus [data-adapttable-part="chip-remove"] {
    min-inline-size: 44px;
    min-block-size: 44px;
  }
}

.adapttable-element-plus-refreshing {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  color: var(--el-text-color-secondary);
}
.adapttable-element-plus
  :is([data-adapttable-part="empty"], [data-adapttable-part="error"]) {
  display: grid;
  justify-items: start;
  gap: 0.5rem;
  padding: 1rem;
}
.adapttable-element-plus [data-adapttable-part="empty"] {
  justify-items: center;
  text-align: center;
}

/* Card fields: one to a line, the label beside its value. */
.adapttable-element-plus dl:has(> [data-adapttable-part="card-row"]) {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  min-inline-size: 0;
}
.adapttable-element-plus dl > [data-adapttable-part="card-row"] {
  display: grid;
  grid-template-columns: minmax(6rem, 2fr) 3fr;
  align-items: baseline;
  gap: 0.5rem;
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.adapttable-element-plus
  dl
  > [data-adapttable-part="card-row"]
  > [data-adapttable-part="card-label"] {
  color: var(--el-text-color-secondary);
  font-size: max(12px, var(--el-font-size-extra-small));
  line-height: 1.5;
  font-weight: 400;
}
.adapttable-element-plus
  dl
  > [data-adapttable-part="card-row"]
  > [data-adapttable-part="card-value"] {
  display: block;
  min-inline-size: 0;
  margin: 0;
  overflow-wrap: anywhere;
}
.adapttable-element-plus[data-density="compact"]
  dl:has(> [data-adapttable-part="card-row"]),
.adapttable-element-plus[data-density="compact"]
  dl
  > [data-adapttable-part="card-row"] {
  gap: 0.25rem;
}

/* The card's head: the select control, the row's title, which wraps, and the
 * detail toggle at the end. */
.adapttable-element-plus-card-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-inline-size: 0;
}
.adapttable-element-plus-card-head > [data-adapttable-part="card-row"] {
  flex: 1 1 auto;
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.adapttable-element-plus-card-head [data-adapttable-part="card-value"] {
  font-size: 1rem;
  font-weight: 600;
}

/* The footer: reorder at the start, edit and row actions at the end. */
.adapttable-element-plus-card-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.adapttable-element-plus-card-footer > [data-adapttable-part="card-actions"] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-inline-start: auto;
}
/* The card's header and footer keep Element Plus's own padding and divider. */
.adapttable-element-plus-mobile-card .el-card__header,
.adapttable-element-plus-mobile-card .el-card__footer {
  padding: 0.5rem var(--el-card-padding, 1rem);
}
.adapttable-element-plus[data-density="compact"]
  .adapttable-element-plus-mobile-card
  :is(.el-card__header, .el-card__footer) {
  padding-block: 0.25rem;
}

/* A selected card takes the primary border on the card itself. */
.adapttable-element-plus [data-adapttable-part="card"][data-selected] {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 1px var(--el-color-primary);
}

/* The totals and what spans the card list, each drawn as a card of its own. */
.adapttable-element-plus
  [data-adapttable-part="cards"]
  > :is(
    [data-adapttable-part="summary-card"],
    [data-adapttable-part="separator-row"],
    [data-adapttable-part="full-width-row"]
  ) {
  padding: 0.75rem;
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-base);
  background: var(--el-bg-color);
}

/* A destructive menu entry reads in the kit's danger colour. */
.el-dropdown-menu__item[data-adapttable-part][data-danger]:not(.is-disabled) {
  color: var(--el-color-danger);
}

/* Every control in a card is a 44 px target, whatever the viewport. */
.adapttable-element-plus
  :is([data-adapttable-part="card"], [data-adapttable-part="group-card"])
  :is(
    .el-button,
    [data-adapttable-part="action-button"],
    [data-adapttable-part="row-actions-trigger"],
    [data-adapttable-part="row-edit-begin"],
    [data-adapttable-part="row-edit-save"],
    [data-adapttable-part="row-edit-cancel"],
    [data-adapttable-part="row-reorder-up"],
    [data-adapttable-part="row-reorder-down"],
    [data-adapttable-part="expand-button"],
    [data-adapttable-part="tree-toggle"],
    [data-adapttable-part="group-toggle"]
  ) {
  min-inline-size: 44px;
  min-block-size: 44px;
}
.adapttable-element-plus [data-adapttable-part="card"] .el-checkbox {
  min-width: 44px;
  min-height: 44px;
  justify-content: center;
}
</style>

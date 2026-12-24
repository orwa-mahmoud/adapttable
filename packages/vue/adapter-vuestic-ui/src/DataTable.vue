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
import { vuesticButton } from "./controls/button";
import { vuesticSelectionCheckbox } from "./controls/checkbox";
import { useVuesticUiLibrary } from "./libraryEnvironment";
import { vuesticCard } from "./presentation/VuesticMobileCards";
import { ROW_ACTIONS_CONTROL, rowActionsControlKey } from "./rowActionsSlot";
import { useVuesticConfirm } from "./vuesticConfirm";
import {
  vuesticColumnGroupToggle,
  vuesticHierarchyControls,
} from "./vuesticHierarchyControls";
import { VUESTIC_GROUP_ROW } from "./vuesticHierarchyControlSlots";
import { vuesticSurfaceControls } from "./vuesticSurfaceControls";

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
const kit = useVuesticUiLibrary();
const confirmRequest = useVuesticConfirm(() => ({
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
  root: ["adapttable-vuestic-ui", props.classNames?.root]
    .filter(Boolean)
    .join(" "),
}));
provideClassNames(() => names.value);
function controls(): TableChromeSlots<TRow> {
  return {
    SortButton: ({ attrs, content }) => vuesticButton(attrs, content),
    SelectionCheckbox: vuesticSelectionCheckbox,
    Card: vuesticCard,
    ColumnGroupToggle: vuesticColumnGroupToggle,
    ResizeHandle: ({ attrs }) => vuesticButton(attrs, null),
    RowActions: ({ controls: actions }) => {
      if (!shell.slotFills.value.get(ROW_ACTIONS_CONTROL.id)?.length)
        throw new Error(
          "AdaptTable: Vuestic UI row actions require rowActions() or rowPinning() from @adapttable/vuestic-ui."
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
    ...vuesticHierarchyControls<TRow>(),
    GroupRow: (props) => {
      if (!shell.slotFills.value.get(VUESTIC_GROUP_ROW.id)?.length)
        throw new Error(
          "AdaptTable: Vuestic UI grouping rows require grouping() from @adapttable/vuestic-ui/grouping."
        );
      return renderFeatureSlot(VUESTIC_GROUP_ROW, shell.slotFills.value, props);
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
    :slots="vuesticSurfaceControls(tableControls())"
    :content="slots"
    :root-ref="setRootElement"
    :scroll-ref="setScrollElement"
  />
</template>

<style>
/*
 * Vuestic UI stacks an open dropdown or modal at its place among the open ones
 * (1, 2, …). The table's popups, drawers and dialogs sit on the kit's teleport
 * layer instead, above the table's sticky header and pinned cells; nested kit
 * controls open inside them.
 */
.va-dropdown__content-wrapper.adapttable-vuestic-ui-layer,
.va-modal.adapttable-vuestic-ui-dialog {
  z-index: var(--va-z-index-teleport-overlay, 1000) !important;
}
/* A sheet is the modal's dialog against the inline end edge at the full
 * height of the viewport, as a drawer. */
.va-modal.adapttable-vuestic-ui-sheet {
  justify-content: flex-end;
  align-items: stretch;
}
.va-modal.adapttable-vuestic-ui-sheet > .va-modal__dialog {
  block-size: 100%;
  max-block-size: 100%;
  margin: 0;
  border-radius: 0;
}
/* The table's colours follow Vuestic UI's colour preset: `createVuestic()`
 * sets the `--va-*` properties on the page, and switching the preset (dark
 * mode) restyles the table with every Vuestic control. The fallbacks are
 * Vuestic's own light preset. */
.adapttable-vuestic-ui,
.adapttable-vuestic-ui-filter-popover,
.adapttable-vuestic-ui-filter-drawer {
  --adapttable-vuestic-ui-primary: var(--va-primary, #154ec1);
  --adapttable-vuestic-ui-primary-bg: color-mix(
    in srgb,
    var(--adapttable-vuestic-ui-primary) 12%,
    var(--adapttable-vuestic-ui-bg)
  );
  --adapttable-vuestic-ui-primary-border: color-mix(
    in srgb,
    var(--adapttable-vuestic-ui-primary) 45%,
    var(--adapttable-vuestic-ui-bg)
  );
  --adapttable-vuestic-ui-danger: var(--va-danger, #e42222);
  --adapttable-vuestic-ui-white: var(--va-text-inverted, #fff);
  --adapttable-vuestic-ui-text: var(--va-text-primary, #262824);
  --adapttable-vuestic-ui-text-secondary: var(--va-secondary, #767c88);
  --adapttable-vuestic-ui-text-placeholder: var(--va-secondary, #767c88);
  --adapttable-vuestic-ui-bg: var(--va-background-secondary, #fff);
  --adapttable-vuestic-ui-fill: var(--va-background-element, #ecf0f1);
  --adapttable-vuestic-ui-border: var(--va-background-border, #dee5f2);
  --adapttable-vuestic-ui-border-secondary: var(
    --va-background-element,
    #ecf0f1
  );
  --adapttable-vuestic-ui-radius: var(--va-block-border-radius, 0.375rem);
  --adapttable-vuestic-ui-radius-sm: var(--va-square-border-radius, 0.25rem);
  --adapttable-vuestic-ui-font-family: var(
    --va-font-family,
    "Source Sans Pro",
    sans-serif
  );
  --adapttable-vuestic-ui-font-size: 14px;
  --adapttable-vuestic-ui-font-size-sm: 12px;
  --adapttable-vuestic-ui-control-height: 36px;
  --adapttable-vuestic-ui-shadow: 0 2px 12px 0
    var(--va-shadow, rgb(0 0 0 / 12%));
}

.adapttable-vuestic-ui {
  color: var(--adapttable-vuestic-ui-text);
  background: var(--adapttable-vuestic-ui-bg);
  font-family: var(--adapttable-vuestic-ui-font-family);
  font-size: var(--adapttable-vuestic-ui-font-size);
  min-inline-size: 0;
}

.adapttable-vuestic-ui .va-button + .va-button {
  margin-inline: 0;
}

.adapttable-vuestic-ui [data-adapttable-part="toolbar"],
.adapttable-vuestic-ui [data-adapttable-part="footer"],
.adapttable-vuestic-ui [data-adapttable-part="pager"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.adapttable-vuestic-ui [data-adapttable-part="toolbar"],
.adapttable-vuestic-ui [data-adapttable-part="footer"] {
  padding: 1rem;
}

/* The page buttons sit at the end of the line. */
.adapttable-vuestic-ui [data-adapttable-part="pager"] {
  margin-inline-start: auto;
}

/* The selection bar lines up with the toolbar and keeps its actions apart. */
.adapttable-vuestic-ui
  :is(
    [data-adapttable-part="bulk-bar"],
    [data-adapttable-part="select-all-banner"]
  ) {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.adapttable-vuestic-ui [data-adapttable-part="bulk-bar"] {
  padding: 0.5rem 1rem;
}

.adapttable-vuestic-ui [data-adapttable-part="scroll-box"] {
  min-inline-size: 0;
  overflow: auto;
}

.adapttable-vuestic-ui [data-adapttable-part="table"] {
  inline-size: 100%;
  border-collapse: separate;
  border-spacing: 0;
}

.adapttable-vuestic-ui :is(th, td) {
  padding: 0.75rem;
  text-align: start;
  vertical-align: middle;
  border-block-end: 1px solid var(--adapttable-vuestic-ui-border-secondary);
}

/* Unspecified utility tracks must not absorb the data columns' spare width. */
:where(.adapttable-vuestic-ui)
  :is(
    [data-adapttable-part="selection-header"],
    [data-adapttable-part="selection-cell"]
  ) {
  inline-size: 1%;
  white-space: nowrap;
}

:where(.adapttable-vuestic-ui)
  [data-adapttable-part="footer"]
  > div:first-child {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
:where(.adapttable-vuestic-ui)
  [data-adapttable-part="footer"]
  > div:first-child
  > span {
  flex-shrink: 0;
  white-space: nowrap;
}
:where(.adapttable-vuestic-ui) [data-adapttable-part="rows-per-page"] {
  flex: 0 0 5rem;
  inline-size: 5rem;
}

.adapttable-vuestic-ui th {
  color: var(--adapttable-vuestic-ui-text);
  background: var(--adapttable-vuestic-ui-fill);
  font-size: 0.875rem;
  font-weight: 600;
}

/* Pinned cells stick over the cells scrolling beneath them, so they paint the
 * table surface; a hovered row's tint still wins. */
.adapttable-vuestic-ui tbody td[data-pinned] {
  background: var(--adapttable-vuestic-ui-bg);
}

.adapttable-vuestic-ui tbody tr:hover > td {
  background: var(--adapttable-vuestic-ui-fill);
}

/* A selected row takes a tint of Vuestic's primary colour. */
.adapttable-vuestic-ui tbody tr[aria-selected="true"] > td {
  background: var(--adapttable-vuestic-ui-primary-bg);
}

.adapttable-vuestic-ui [data-adapttable-part="filter-header-trigger"] {
  margin-inline-start: 0.25rem;
  vertical-align: middle;
}

.adapttable-vuestic-ui [data-adapttable-part="sort-button"] {
  --va-button-font-size: 1em;
  --va-button-content-px: 0;
  border: 0;
  padding: 0;
  height: auto;
  background: transparent;
  font-size: inherit;
  font-weight: inherit;
  color: inherit;
}

.adapttable-vuestic-ui
  :is([data-adapttable-part="cards"], [data-adapttable-part="loading-cards"]) {
  display: grid;
  gap: 0.75rem;
  padding: 0.75rem;
}
.adapttable-vuestic-ui
  [data-adapttable-part="loading-card"]
  [data-adapttable-part="loading-line"]
  + [data-adapttable-part="loading-line"] {
  margin-block-start: 0.5rem;
}

.adapttable-vuestic-ui [data-adapttable-part="card"] {
  padding: 1rem;
  border: 1px solid var(--adapttable-vuestic-ui-border-secondary);
  border-radius: var(--adapttable-vuestic-ui-radius);
  box-shadow: var(--adapttable-vuestic-ui-shadow);
}

@media (max-width: 40rem) {
  .adapttable-vuestic-ui .va-button {
    min-block-size: 2.75rem;
  }
  .adapttable-vuestic-ui :is(.va-input-wrapper, .va-select) {
    max-inline-size: 100%;
  }
}

/*
 * Vuestic UI clips its native checkbox to a pixel inside the painted square.
 * Stretched transparent over the square, the real input is what a pointer
 * presses, as in the other kits.
 */
.adapttable-vuestic-ui-checkbox .va-checkbox__input {
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  margin: 0;
  overflow: visible;
  clip: auto;
  clip-path: none;
  white-space: normal;
  opacity: 0;
  cursor: inherit;
}

/* A checklist filter is a fieldset named by its legend, laid out as a field. */
.adapttable-vuestic-ui-fieldset {
  min-inline-size: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
.adapttable-vuestic-ui-fieldset > legend {
  padding: 0;
}

.adapttable-vuestic-ui-visually-hidden {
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

/* The filter popover is the card Vuestic UI's dropdown floats. */
.va-card.adapttable-vuestic-ui-filter-popover {
  overflow: visible;
  border: 0;
}

.adapttable-vuestic-ui-drawer-card {
  min-block-size: 100%;
  border-radius: 0;
  box-shadow: none;
}

.adapttable-vuestic-ui-filter-popover [data-adapttable-part="filters-body"],
.adapttable-vuestic-ui-filter-drawer [data-adapttable-part="filters-body"],
.adapttable-vuestic-ui [data-adapttable-part="filters-form"] {
  display: grid;
  gap: 0.75rem;
  min-inline-size: 0;
}

.adapttable-vuestic-ui-filter-popover :is(.va-input-wrapper, .va-select),
.adapttable-vuestic-ui-filter-drawer :is(.va-input-wrapper, .va-select),
.adapttable-vuestic-ui
  [data-adapttable-part="filter-field"]
  :is(.va-input-wrapper, .va-select) {
  min-inline-size: 0;
  inline-size: 100%;
}

.adapttable-vuestic-ui-filter-popover [data-adapttable-part="filters-header"],
.adapttable-vuestic-ui-filter-drawer [data-adapttable-part="filters-header"],
.adapttable-vuestic-ui-filter-popover [data-adapttable-part="filters-footer"],
.adapttable-vuestic-ui-filter-drawer [data-adapttable-part="filters-footer"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding-block: 0.5rem;
}

.adapttable-vuestic-ui-checklist-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-inline-size: 0;
}

.adapttable-vuestic-ui-table {
  overflow: visible;
}

.adapttable-vuestic-ui-mobile-card[data-adapttable-part="card"] {
  padding: 0;
}

.adapttable-vuestic-ui
  [data-adapttable-part="card-value"]
  [data-adapttable-part="edit-cell-activate"] {
  max-inline-size: 100%;
  height: auto;
  min-block-size: 2.75rem;
  overflow-wrap: anywhere;
  white-space: normal;
}
/* An editable value is a 44 px target, so its label is centred beside it. */
.adapttable-vuestic-ui
  dl
  > [data-adapttable-part="card-row"]:has(
    [data-adapttable-part="edit-cell-activate"]
  ) {
  align-items: center;
}

/* The field pushes the toolbar controls to the end of the row; its icon is
 * drawn in the input's own slot before the text. */
.adapttable-vuestic-ui [data-adapttable-part="search-field"] {
  display: flex;
  align-items: center;
  flex: 1 1 14rem;
  max-inline-size: 28rem;
  min-inline-size: 0;
  margin-inline-end: auto;
}
.adapttable-vuestic-ui [data-adapttable-part="search-icon"] {
  color: var(--adapttable-vuestic-ui-text-placeholder);
}

.adapttable-vuestic-ui[data-density="compact"] :is(th, td) {
  padding-block: 4px;
}

.adapttable-vuestic-ui [data-adapttable-part="resize-handle"] {
  padding: 0;
  inline-size: 0.5rem;
  min-inline-size: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  cursor: col-resize;
}

.adapttable-vuestic-ui [data-adapttable-part="group-cell"] > span,
.adapttable-vuestic-ui [data-adapttable-part="group-card"] > div:first-child {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.adapttable-vuestic-ui
  :is(
    [data-adapttable-part="group-card"],
    [data-adapttable-part="group-footer-card"],
    [data-adapttable-part="group-more-card"]
  ) {
  padding: 0.75rem;
  border: 1px solid var(--adapttable-vuestic-ui-border-secondary);
  border-radius: var(--adapttable-vuestic-ui-radius);
  background: var(--adapttable-vuestic-ui-fill);
}

.adapttable-vuestic-ui [data-adapttable-part="group-label"] {
  font-weight: 600;
}

.adapttable-vuestic-ui [data-adapttable-part="group-count"] {
  color: var(--adapttable-vuestic-ui-text-secondary);
  font-size: var(--adapttable-vuestic-ui-font-size-sm);
}

/* Pinned rows are named by core; match the family by prefix. */
.adapttable-vuestic-ui
  [data-adapttable-part^="pinned-"]:not(
    [data-adapttable-part^="pinned-summary"]
  ) {
  background: var(--adapttable-vuestic-ui-bg);
}

.adapttable-vuestic-ui [data-adapttable-part^="pinned-summary"] {
  background: var(--adapttable-vuestic-ui-fill);
  font-weight: 600;
}

.adapttable-vuestic-ui [data-adapttable-part^="pinned-"] > td {
  background: inherit;
}

/* A menu entry keeps the height of the kit's small button. */
.adapttable-vuestic-ui-menu .va-menu-item[data-danger] {
  color: var(--va-danger, #e42222);
}

.adapttable-vuestic-ui-menu .va-menu-item > td {
  padding-block: 0.375rem;
}

.adapttable-vuestic-ui [data-adapttable-part="separator-cell"] {
  border-block-start: 1px solid var(--adapttable-vuestic-ui-border-secondary);
}

.adapttable-vuestic-ui
  :is(
    .adapttable-vuestic-ui-table,
    .adapttable-vuestic-ui-card,
    .adapttable-vuestic-ui-card-body
  ) {
  overflow: visible;
}
.adapttable-vuestic-ui [data-adapttable-part="find-bar"] {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.5rem;
  border: 1px solid var(--adapttable-vuestic-ui-border-secondary);
  border-radius: var(--adapttable-vuestic-ui-radius);
  background: var(--adapttable-vuestic-ui-fill);
}

.adapttable-vuestic-ui
  [data-adapttable-part="find-bar"]
  > .adapttable-vuestic-ui-find-input {
  flex: 1 1 12rem;
  min-width: 0;
}

.adapttable-vuestic-ui [data-adapttable-part="find-count"] {
  color: var(--adapttable-vuestic-ui-text-secondary);
  white-space: nowrap;
}
.adapttable-vuestic-ui [data-adapttable-part="status-bar"],
.adapttable-vuestic-ui [data-adapttable-part="selection-stats"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 1rem;
  font-variant-numeric: tabular-nums;
}

.adapttable-vuestic-ui [data-adapttable-part="status-bar"] {
  padding-block: 0.5rem;
  border-block-start: 1px solid var(--adapttable-vuestic-ui-border-secondary);
}
.adapttable-vuestic-ui-column-panel [data-adapttable-part="column-menu-item"] {
  display: grid;
  grid-template-columns: 2rem 2rem minmax(0, 1fr) 2rem 2rem;
  align-items: center;
  gap: 0.25rem;
  margin-block: 0.25rem;
}
.adapttable-vuestic-ui-column-panel [data-adapttable-part="column-menu-grip"] {
  grid-column: 1;
}
.adapttable-vuestic-ui-column-panel
  [data-adapttable-part="column-menu-visibility"] {
  grid-column: 2;
}
.adapttable-vuestic-ui-column-panel [data-adapttable-part="column-menu-label"] {
  grid-column: 3;
  overflow-wrap: anywhere;
}
.adapttable-vuestic-ui-column-panel [data-adapttable-part="column-menu-pin"] {
  grid-column: 4;
}
.adapttable-vuestic-ui-column-panel [data-adapttable-part="column-menu-more"] {
  grid-column: 5;
}
.adapttable-vuestic-ui-column-panel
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
.adapttable-vuestic-ui-column-panel
  [data-adapttable-part="column-menu-submenu"] {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0.5rem;
  border-radius: var(--adapttable-vuestic-ui-radius);
  background: var(--adapttable-vuestic-ui-fill);
}
.adapttable-vuestic-ui-column-panel
  [data-adapttable-part="column-menu-choice"] {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  width: 100%;
}
.adapttable-vuestic-ui-column-panel
  [data-adapttable-part="column-menu-choice-select"] {
  flex: 1 1 9rem;
  min-width: 0;
}
.adapttable-vuestic-ui-column-panel
  [data-adapttable-part="column-menu-header"] {
  margin-block-end: 0.5rem;
  font-weight: 600;
}
.adapttable-vuestic-ui-column-panel [data-adapttable-part="column-menu-bulk"] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin-block: 0.5rem;
}
.adapttable-vuestic-ui-column-panel
  [data-adapttable-part="column-menu-bulk-button"] {
  margin-inline-start: 0;
}
.adapttable-vuestic-ui-column-panel
  :is(
    [data-adapttable-part="column-menu-label"][data-hidden],
    [data-adapttable-part="column-menu-grip"]
  ) {
  color: var(--adapttable-vuestic-ui-text-secondary);
}
.adapttable-vuestic-ui-column-panel
  :is(
    [data-adapttable-part="column-rename-error"],
    [data-adapttable-part="header-rename-error"]
  ) {
  color: var(--adapttable-vuestic-ui-danger);
}
.adapttable-vuestic-ui-column-panel [data-active] {
  color: var(--adapttable-vuestic-ui-primary);
  background: var(--adapttable-vuestic-ui-primary-bg);
  border-color: var(--adapttable-vuestic-ui-primary-border);
}
.adapttable-vuestic-ui [data-adapttable-part="header-rename-error"] {
  color: var(--adapttable-vuestic-ui-danger);
}

/* An omitted mobile label leaves the value the full card width. */
.adapttable-vuestic-ui
  [data-adapttable-part="card-row"]:has(
    > [data-adapttable-part="card-label"]:empty
  ) {
  display: block;
  color: var(--adapttable-vuestic-ui-text-secondary);
}
.adapttable-vuestic-ui [data-adapttable-part="card-label"]:empty {
  display: none;
}

.adapttable-vuestic-ui
  [data-adapttable-part="group-card"]
  [data-adapttable-part="group-aggregate"] {
  margin-inline-start: 0.375rem;
  font-variant-numeric: tabular-nums;
}

.adapttable-vuestic-ui
  [data-adapttable-part="group-row"]
  [data-adapttable-part="group-label"] {
  margin-inline-start: 0.5rem;
  font-weight: 600;
}
.adapttable-vuestic-ui
  [data-adapttable-part="group-row"]
  [data-adapttable-part="group-count"] {
  margin-inline-start: 0.375rem;
  font-size: 0.875em;
}

.adapttable-vuestic-ui [data-adapttable-part="chips"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  padding: 0.5rem 0;
  list-style: none;
  min-inline-size: 0;
}
.adapttable-vuestic-ui [data-adapttable-part="chip"] {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  max-inline-size: 100%;
  padding-inline-start: 0.625rem;
  border: 1px solid var(--adapttable-vuestic-ui-primary-border);
  border-radius: var(--adapttable-vuestic-ui-radius);
  background: var(--adapttable-vuestic-ui-primary-bg);
  color: var(--adapttable-vuestic-ui-primary);
  font-size: 0.8125rem;
  overflow-wrap: anywhere;
}
.adapttable-vuestic-ui [data-adapttable-part="chip"]:last-child {
  padding-inline-start: 0;
  border: 0;
  background: transparent;
}
.adapttable-vuestic-ui [data-adapttable-part="chip-remove"] {
  flex: 0 0 auto;
  margin: 0;
  min-inline-size: 2rem;
  min-block-size: 2rem;
}
@media (max-width: 767px), (pointer: coarse) {
  .adapttable-vuestic-ui [data-adapttable-part="chip-remove"] {
    min-inline-size: 44px;
    min-block-size: 44px;
  }
}

.adapttable-vuestic-ui-refreshing {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  color: var(--adapttable-vuestic-ui-text-secondary);
}
/* A table with no rows says so in the middle, its clear button below. */
.adapttable-vuestic-ui [data-adapttable-part="empty"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 2rem 1rem;
  text-align: center;
}
.adapttable-vuestic-ui [data-adapttable-part="error"] {
  padding: 1rem;
}
.adapttable-vuestic-ui-error-retry {
  margin-block-start: 0.5rem;
}

/* Card fields: one to a line, the label beside its value. */
.adapttable-vuestic-ui dl:has(> [data-adapttable-part="card-row"]) {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  min-inline-size: 0;
}
.adapttable-vuestic-ui dl > [data-adapttable-part="card-row"] {
  display: grid;
  grid-template-columns: minmax(6rem, 2fr) 3fr;
  align-items: baseline;
  gap: 0.5rem;
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.adapttable-vuestic-ui
  dl
  > [data-adapttable-part="card-row"]
  > [data-adapttable-part="card-label"] {
  color: var(--adapttable-vuestic-ui-text-secondary);
  font-size: 0.875em;
  line-height: 1.5;
  font-weight: 400;
}
.adapttable-vuestic-ui
  dl
  > [data-adapttable-part="card-row"]
  > [data-adapttable-part="card-value"] {
  display: block;
  min-inline-size: 0;
  margin: 0;
  overflow-wrap: anywhere;
}
.adapttable-vuestic-ui[data-density="compact"]
  dl:has(> [data-adapttable-part="card-row"]),
.adapttable-vuestic-ui[data-density="compact"]
  dl
  > [data-adapttable-part="card-row"] {
  gap: 0.25rem;
}

/* The card's title holds the select control, the row's title, which wraps,
 * and the detail toggle at the end, in the row's own type size. */
.adapttable-vuestic-ui-mobile-card .adapttable-vuestic-ui-card-title {
  font-size: inherit;
  letter-spacing: normal;
  text-transform: none;
}
.adapttable-vuestic-ui-card-head {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 0.5rem;
  min-inline-size: 0;
}
.adapttable-vuestic-ui-card-head > [data-adapttable-part="card-row"] {
  flex: 1 1 auto;
  min-inline-size: 0;
  overflow-wrap: anywhere;
}
.adapttable-vuestic-ui-card-head [data-adapttable-part="card-value"] {
  font-size: 1rem;
  font-weight: 600;
}

/* The card's actions: reorder at the start, edit and row actions at the end. */
.adapttable-vuestic-ui-card-footer {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.adapttable-vuestic-ui-card-footer > [data-adapttable-part="card-actions"] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-inline-start: auto;
}

/* A selected card takes the primary border on the card itself. */
.adapttable-vuestic-ui [data-adapttable-part="card"][data-selected] {
  box-shadow: 0 0 0 2px var(--adapttable-vuestic-ui-primary);
}

/* The totals and what spans the card list, each drawn as a card of its own. */
.adapttable-vuestic-ui
  [data-adapttable-part="cards"]
  > :is(
    [data-adapttable-part="summary-card"],
    [data-adapttable-part="separator-row"],
    [data-adapttable-part="full-width-row"]
  ) {
  padding: 0.75rem;
  border: 1px solid var(--adapttable-vuestic-ui-border);
  border-radius: var(--adapttable-vuestic-ui-radius);
  background: var(--adapttable-vuestic-ui-bg);
}

/* Every control in a card is a 44 px target, whatever the viewport. */
.adapttable-vuestic-ui
  :is([data-adapttable-part="card"], [data-adapttable-part="group-card"])
  :is(
    .va-button,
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
.adapttable-vuestic-ui [data-adapttable-part="card"] .va-checkbox {
  position: relative;
  min-width: 44px;
  min-height: 44px;
  justify-content: center;
}
/* The real input stretches over that whole target rather than the square, so
 * a press anywhere in it toggles the box. */
.adapttable-vuestic-ui
  [data-adapttable-part="card"]
  .adapttable-vuestic-ui-checkbox
  .va-checkbox__square {
  position: static;
}
</style>

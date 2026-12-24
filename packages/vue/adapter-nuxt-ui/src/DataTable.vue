<script setup lang="ts" generic="TRow">
import type {
  ColumnLayoutState,
  DataTableHandle,
  TableDensity,
} from "@adapttable/vue";
import {
  ColumnGroupToggleChrome,
  type DataTableProps,
  type DataTableSlots,
  DataTableSurfaceChrome,
  defaultConfirm,
  FULLSCREEN_MODEL,
  GROUP_ROW,
  keepTableControls,
  keptAttrs,
  mergeVueAttrs,
  provideDataTableClassNames,
  renderFeatureSlot,
  type TableChromeSlots,
  useDataTableShell,
  withKitEnvironment,
} from "@adapttable/vue/adapter";
import UApp from "@nuxt/ui/components/App.vue";
import { h, onBeforeUnmount, onBeforeUpdate, shallowRef, watch } from "vue";

import { withNuxtHint } from "./controls/hint";
import NuxtButton from "./controls/NuxtButton.vue";
import { provideNuxtPortalContainer } from "./controls/portalContext";
import { nuxtSelection } from "./controls/selection";
import { provideNuxtDensity } from "./densityContext";
import { useNuxtLibrary } from "./libraryEnvironment";
import { ROW_ACTIONS_CONTROL, rowActionsControlKey } from "./rowActionsSlot";
import { nuxtSurface } from "./surface";
import { nuxtRowCard } from "./table/cards";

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
  footerSlot.value = slots.footer;
  cardSlot.value = slots.card;
});
const kit = useNuxtLibrary(() => props.features);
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
      confirm: props.confirm ?? defaultConfirm,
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
const names = keptAttrs(() => props.classNames ?? {});
const fullscreen = shell.state.get(FULLSCREEN_MODEL);
const portalContainer = provideNuxtPortalContainer(
  () => fullscreen.value?.container
);
provideDataTableClassNames(() => names.value);
provideNuxtDensity(() => shell.density.value);
function controls(): TableChromeSlots<TRow> {
  return {
    SortButton: ({ attrs, content }) =>
      h(
        NuxtButton,
        { attrs: mergeVueAttrs({ variant: "ghost" }, attrs) },
        () => content
      ),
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
            [nuxtSelection(control)]
          )
        : nuxtSelection(control),
    Card: nuxtRowCard<TRow>,
    ColumnGroupToggle: (control) =>
      ColumnGroupToggleChrome({
        ...control,
        slots: {
          Button: ({ label, expanded, className, onClick }) =>
            withNuxtHint({ text: label, name: label }, (hint) =>
              h(
                NuxtButton,
                {
                  attrs: {
                    ...hint,
                    "data-adapttable-part": "column-group-toggle",
                    "aria-expanded": expanded,
                    "aria-label": label,
                    class: className,
                    onClick,
                  },
                },
                () => h("span", { "aria-hidden": "true" }, expanded ? "−" : "+")
              )
            ),
        },
      }),
    ResizeHandle: ({ attrs }) =>
      h(NuxtButton, { attrs: mergeVueAttrs({ variant: "ghost" }, attrs) }),
    TreeToggle: ({ attrs, expanded, loading }) => {
      const glyph = expanded ? "−" : "+";
      return h(NuxtButton, { attrs }, () =>
        h("span", { "aria-hidden": "true" }, loading ? "…" : glyph)
      );
    },
    RowDetailToggle: ({ attrs, expanded }) =>
      h(NuxtButton, { attrs }, () =>
        h("span", { "aria-hidden": "true" }, expanded ? "−" : "+")
      ),
    RowActions: ({ controls: actions }) => {
      if (!shell.slotFills.value.get(ROW_ACTIONS_CONTROL.id)?.length)
        throw new Error(
          "AdaptTable: Nuxt UI row actions require rowActions() or rowPinning() from @adapttable/nuxt-ui."
        );
      return renderFeatureSlot(
        rowActionsControlKey<TRow>(),
        shell.slotFills.value,
        {
          controls: actions,
          layout: props.rowActionsLayout,
          label: shell.table.labels.value.rowActionsMenu,
          classNames: names.value,
        }
      );
    },
    GroupRow: (control) => {
      if (!shell.slotFills.value.get(GROUP_ROW.id)?.length)
        throw new Error(
          "AdaptTable: Nuxt UI grouping rows require the Nuxt UI grouping feature."
        );
      return renderFeatureSlot(GROUP_ROW, shell.slotFills.value, control);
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
const root = shallowRef<HTMLElement | null>(null);
const scroll = shallowRef<HTMLElement | null>(null);
const surface = {
  rootElement: () => root.value,
  scrollElement: () => scroll.value,
};
watch([root, scroll], () => shell.setSurface(surface), {
  immediate: true,
  flush: "sync",
});
onBeforeUnmount(() => shell.setSurface(null));
defineExpose<DataTableHandle<TRow>>(shell.handle);
function rootRef(element: HTMLElement | null): void {
  root.value = element;
}
function scrollRef(element: HTMLElement | null): void {
  scroll.value = element;
}
</script>

<template>
  <UApp
    :dir="shell.table.dir.value"
    :portal="portalContainer ?? 'body'"
    :toaster="null"
  >
    <DataTableSurfaceChrome
      v-bind="$attrs"
      class="adapttable-nuxt"
      :model="shell"
      :options="{
        ...props,
        searchable,
        classNames: names,
      }"
      :slots="nuxtSurface(tableControls())"
      :content="slots"
      :root-ref="rootRef"
      :scroll-ref="scrollRef"
    />
  </UApp>
</template>

<style>
@source inline("px-2 py-1.5 text-xs p-3 sm:p-3");

@layer components {
  /* The row actions and row move menus: a tight column of entries. */
  .adapttable-nuxt-row-menu {
    min-width: 10rem;
    max-height: 70dvh;
    max-width: min(28rem, calc(100vw - 2rem));
    overflow-y: auto;
  }
  .adapttable-nuxt-row-menu-body {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .adapttable-nuxt {
    border: 1px solid var(--ui-border);
    border-radius: var(--ui-radius);
    color: var(--ui-text);
    background: var(--ui-bg);
  }
  .adapttable-nuxt > [data-adapttable-part="toolbar"],
  .adapttable-nuxt > [data-adapttable-part="footer"] {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    padding: 1rem;
  }
  /* The page buttons sit at the end of the line. */
  .adapttable-nuxt [data-adapttable-part="pager"] {
    margin-inline-start: auto;
  }

  /* The selection bar lines up with the toolbar and keeps its actions apart. */
  .adapttable-nuxt
    :is(
      [data-adapttable-part="bulk-bar"],
      [data-adapttable-part="select-all-banner"]
    ) {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
  .adapttable-nuxt [data-adapttable-part="bulk-bar"] {
    padding: 0.5rem 1rem;
  }
  .adapttable-nuxt [data-adapttable-part="scroll-box"] {
    overflow-x: auto;
  }
  /* The field pushes the toolbar controls to the end of the row. */
  .adapttable-nuxt
    > [data-adapttable-part="toolbar"]
    > [data-adapttable-part="search-field"] {
    flex: 1 1 15rem;
    max-inline-size: 24rem;
    margin-inline-end: auto;
  }
  .adapttable-nuxt [data-adapttable-part="pager"] {
    display: flex;
    gap: 0.25rem;
    align-items: center;
  }
  .adapttable-nuxt
    :is(
      [data-adapttable-part="cards"],
      [data-adapttable-part="loading-cards"]
    ) {
    display: grid;
    gap: 0.75rem;
    padding: 0.75rem;
  }
  .adapttable-nuxt
    [data-adapttable-part="loading-card"]
    [data-adapttable-part="loading-line"]
    + [data-adapttable-part="loading-line"] {
    margin-block-start: 0.5rem;
  }
  .adapttable-nuxt button:not([role="checkbox"]) {
    min-height: 2.25rem;
  }
  .adapttable-nuxt[data-density="compact"] > [data-adapttable-part="toolbar"],
  .adapttable-nuxt[data-density="compact"] > [data-adapttable-part="footer"] {
    gap: 0.5rem;
    padding: 0.75rem;
  }
  .adapttable-nuxt[data-density="compact"] [data-adapttable-part="cards"] {
    gap: 0.5rem;
    padding: 0.5rem;
  }
  .adapttable-nuxt[data-density="compact"] button:not([role="checkbox"]) {
    min-height: 2rem;
  }
  @media (pointer: coarse) {
    .adapttable-nuxt button:not([role="checkbox"]),
    .adapttable-nuxt[data-density="compact"] button:not([role="checkbox"]) {
      min-height: 2.75rem;
    }
  }
  .adapttable-nuxt-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.875rem;
  }
  .adapttable-nuxt-table :is(th, td) {
    padding-block: 0.625rem;
  }
  .adapttable-nuxt[data-density="compact"] .adapttable-nuxt-table :is(th, td) {
    padding-block: 0.25rem;
  }
  .adapttable-nuxt-table th {
    text-align: start;
  }
  /* The checkbox column stays as narrow as its checkbox, so the data columns
   * take the spare width. */
  .adapttable-nuxt-table
    :is(
      [data-adapttable-part="selection-header"],
      [data-adapttable-part="selection-cell"]
    ) {
    inline-size: 1%;
    white-space: nowrap;
  }
  .adapttable-nuxt-table tbody tr:hover {
    background: var(--ui-bg-muted);
  }
  /* Pinned cells stick over the cells scrolling beneath them, so they paint
   * the table surface, and the row's hover surface while it is hovered. */
  .adapttable-nuxt-table [data-pinned] {
    background: var(--ui-bg);
  }
  .adapttable-nuxt-table tbody tr:hover > [data-pinned] {
    background: var(--ui-bg-muted);
  }
  /* A selected row takes Nuxt UI's elevated surface, opaque so its pinned
   * cells carry it too. */
  .adapttable-nuxt-table tbody tr[aria-selected="true"],
  .adapttable-nuxt-table tbody tr[aria-selected="true"] > [data-pinned] {
    background: var(--ui-bg-elevated);
  }
}

/* Unlayered, so it is tighter than the padding utilities of Nuxt UI's card. */
.adapttable-nuxt-row-menu-body {
  padding: 0.375rem;
}

/* Unlayered, so these size Nuxt UI buttons past its padding and height
 * utilities. A sort caption lines up with the column's text, and the resize
 * handle is a hairline at the column's edge that takes the primary color while
 * it is hovered or focused. */
.adapttable-nuxt-table td {
  vertical-align: middle;
}
.adapttable-nuxt-table [data-adapttable-part="sort-button"] {
  padding-inline: 0;
}
.adapttable-nuxt-table [data-adapttable-part="resize-handle"] {
  min-height: 0;
  padding: 0;
  border-radius: 0;
  background: transparent;
}
.adapttable-nuxt-table [data-adapttable-part="resize-handle"]::after {
  content: "";
  position: absolute;
  inset-block: 25%;
  inset-inline-start: 50%;
  inline-size: 1px;
  background: var(--ui-border-accented);
}
.adapttable-nuxt-table
  [data-adapttable-part="resize-handle"]:is(:hover, :focus-visible)::after {
  inset-block: 0;
  inline-size: 2px;
  background: var(--ui-primary);
}

.adapttable-nuxt [data-adapttable-part="group-card"] > div:first-child {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.adapttable-nuxt
  [data-adapttable-part="group-card"]
  [data-adapttable-part="group-aggregate"] {
  margin-inline-start: 0.375rem;
  font-variant-numeric: tabular-nums;
}

.adapttable-nuxt
  [data-adapttable-part="group-row"]
  [data-adapttable-part="group-label"] {
  margin-inline-start: 0.5rem;
  font-weight: 600;
}
.adapttable-nuxt
  [data-adapttable-part="group-row"]
  [data-adapttable-part="group-count"] {
  margin-inline-start: 0.375rem;
  font-size: 0.875em;
}

.adapttable-nuxt [data-adapttable-part="chips"] {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  padding: 0.5rem 0;
  list-style: none;
  min-inline-size: 0;
}
.adapttable-nuxt [data-adapttable-part="chip"] {
  display: inline-flex;
  align-items: center;
  max-inline-size: 100%;
}
.adapttable-nuxt-chip {
  gap: 0.25rem;
  max-inline-size: 100%;
  padding-block: 0;
  padding-inline-end: 0;
  overflow-wrap: anywhere;
}
.adapttable-nuxt [data-adapttable-part="chip-remove"] {
  flex: 0 0 auto;
  margin: 0;
  min-inline-size: 2rem;
  min-block-size: 2rem;
}
@media (max-width: 767px) {
  .adapttable-nuxt [data-adapttable-part="chip-remove"] {
    min-inline-size: 44px;
    min-block-size: 44px;
  }
}

/* One card: a header line with the select control, the title and the detail
   toggle; one field per line, label beside value; a footer line for reorder
   and the row's actions. */
.adapttable-nuxt-card {
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
}
.adapttable-nuxt-card > :nth-child(2) {
  flex: 1 1 auto;
}
.adapttable-nuxt-card[data-selected] {
  outline: 0;
  box-shadow: inset 0 0 0 2px var(--ui-primary);
}
.adapttable-nuxt-card-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-inline-size: 0;
}
.adapttable-nuxt-card-title {
  flex: 1 1 auto;
  min-inline-size: 0;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.adapttable-nuxt-card dl {
  display: grid;
  gap: 0.5rem;
  margin: 0;
  min-inline-size: 0;
}
.adapttable-nuxt-card-header [data-adapttable-part="card-row"] {
  flex: 1 1 auto;
  min-inline-size: 0;
}
.adapttable-nuxt-card dl > [data-adapttable-part="card-row"] {
  display: grid;
  grid-template-columns: minmax(6rem, 2fr) 3fr;
  align-items: baseline;
  column-gap: 0.75rem;
  min-inline-size: 0;
}
.adapttable-nuxt-card [data-adapttable-part="card-label"] {
  color: var(--ui-text-muted);
  font-size: 0.8125rem;
  line-height: 1.5;
}
.adapttable-nuxt-card [data-adapttable-part="card-value"] {
  min-inline-size: 0;
  margin: 0;
  overflow-wrap: anywhere;
}
/* A second field without a label sits under the title, the card's width. */
.adapttable-nuxt-card
  [data-adapttable-part="card-row"]:has(
    > [data-adapttable-part="card-label"]:empty
  ) {
  display: block;
}
.adapttable-nuxt-card [data-adapttable-part="card-label"]:empty {
  display: none;
}
.adapttable-nuxt-card-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.adapttable-nuxt-card [data-adapttable-part="card-actions"] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-inline-start: auto;
}
.adapttable-nuxt-card [data-adapttable-part="card-detail"] {
  margin-block-start: 0.75rem;
}
/* The summary and a row that takes the whole line sit on a card's surface. */
.adapttable-nuxt-cards
  > :is(
    [data-adapttable-part="summary-card"],
    [data-adapttable-part="full-width-row"],
    [data-adapttable-part="separator-row"]
  ) {
  padding: 1rem;
  border: 1px solid var(--ui-border);
  border-radius: calc(var(--ui-radius) * 2);
  background: var(--ui-bg);
}
.adapttable-nuxt[data-density="compact"] .adapttable-nuxt-card dl {
  gap: 0.25rem;
  font-size: 0.8125rem;
}

/* Every control in a card is a 44 px touch target, whatever the viewport:
   the list shows on tablets and in narrow panes too. */
.adapttable-nuxt-card button:not([role="checkbox"]),
.adapttable-nuxt [data-adapttable-part="group-card"] button,
.adapttable-nuxt-card
  :is(
    [data-adapttable-part="action-button"],
    [data-adapttable-part="row-actions-trigger"],
    [data-adapttable-part="row-edit-begin"],
    [data-adapttable-part="row-edit-save"],
    [data-adapttable-part="row-edit-cancel"],
    [data-adapttable-part="row-reorder-up"],
    [data-adapttable-part="row-reorder-down"],
    [data-adapttable-part="expand-button"],
    [data-adapttable-part="tree-toggle"],
    [data-adapttable-part="edit-cell-activate"]
  ) {
  min-inline-size: 44px;
  min-block-size: 44px;
  flex-shrink: 0;
}
/* A value to edit wraps from the line's start, as plain cells do. */
.adapttable-nuxt [data-adapttable-part="edit-cell-activate"] {
  justify-content: flex-start;
  text-align: start;
}
.adapttable-nuxt-card [data-adapttable-part="edit-cell-activate"] {
  justify-content: flex-start;
  text-align: start;
}
.adapttable-nuxt-refreshing-label {
  display: block;
  font-size: 0.8125rem;
}
</style>

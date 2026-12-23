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

import NuxtButton from "./controls/NuxtButton.vue";
import { provideNuxtPortalContainer } from "./controls/portalContext";
import { nuxtSelection } from "./controls/selection";
import { provideNuxtDensity } from "./densityContext";
import { useNuxtLibrary } from "./libraryEnvironment";
import { ROW_ACTIONS_CONTROL, rowActionsControlKey } from "./rowActionsSlot";
import { nuxtSurface } from "./surface";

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
    ColumnGroupToggle: (control) =>
      ColumnGroupToggleChrome({
        ...control,
        slots: {
          Button: ({ label, expanded, className, onClick }) =>
            h(
              NuxtButton,
              {
                attrs: {
                  "data-adapttable-part": "column-group-toggle",
                  "aria-expanded": expanded,
                  "aria-label": label,
                  title: label,
                  class: className,
                  onClick,
                },
              },
              () => h("span", { "aria-hidden": "true" }, expanded ? "−" : "+")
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
  .adapttable-nuxt [data-adapttable-part="cards"] {
    display: grid;
    gap: 0.75rem;
    padding: 0.75rem;
  }
  .adapttable-nuxt [data-adapttable-part="card-row"] {
    display: grid;
    grid-template-columns: minmax(6rem, 1fr) 2fr;
    gap: 0.75rem;
  }
  .adapttable-nuxt [data-adapttable-part="card-label"] {
    color: var(--ui-text-muted);
  }
  .adapttable-nuxt [data-adapttable-part="card-value"] {
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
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
  .adapttable-nuxt[data-density="compact"] [data-adapttable-part="card-row"] {
    gap: 0.5rem;
    font-size: 0.8125rem;
  }
  .adapttable-nuxt[data-density="compact"] button:not([role="checkbox"]) {
    min-height: 2rem;
  }
  @media (pointer: coarse) {
    .adapttable-nuxt button,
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
}

/* Unlayered, so these size Nuxt UI buttons past its padding and height
 * utilities. A sort caption lines up with the column's text, and the resize
 * handle is a hairline at the column's edge that takes the primary color while
 * it is hovered or focused. */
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

/* An omitted mobile label leaves the value the full card width. */
.adapttable-nuxt
  [data-adapttable-part="card-row"]:has(
    > [data-adapttable-part="card-label"]:empty
  ) {
  display: block;
}
.adapttable-nuxt [data-adapttable-part="card-label"]:empty {
  display: none;
}
.adapttable-nuxt
  [data-adapttable-part="card-row"]:has(
    > [data-adapttable-part="card-label"]:empty
  )
  > [data-adapttable-part="card-value"] {
  margin: 0;
  text-align: start;
  font-size: 1.05em;
  font-weight: 600;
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
  gap: 0.375rem;
  max-inline-size: 100%;
  padding-inline-start: 0.625rem;
  border: 1px solid var(--ui-border);
  border-radius: calc(var(--ui-radius) * 1.5);
  background: var(--ui-bg-elevated);
  color: var(--ui-text);
  font-size: 0.8125rem;
  overflow-wrap: anywhere;
}
.adapttable-nuxt [data-adapttable-part="chip"]:last-child {
  padding-inline-start: 0;
  border: 0;
  background: transparent;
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

/* Card fields use the available card width, including embedded phone previews. */
.adapttable-nuxt dl:has(> [data-adapttable-part="card-row"]) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 7rem), 1fr));
  gap: 0.75rem;
  margin: 0.75rem 0;
  min-inline-size: 0;
}
.adapttable-nuxt dl > [data-adapttable-part="card-row"] {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.25rem;
  min-inline-size: 0;
  padding: 0.625rem;
  border: 0;
  border-radius: calc(var(--ui-radius) * 1.5);
  background: var(--ui-bg-muted);
  overflow-wrap: anywhere;
}
.adapttable-nuxt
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
.adapttable-nuxt
  dl
  > [data-adapttable-part="card-row"]
  > [data-adapttable-part="card-label"] {
  font-size: 0.75rem;
  line-height: 1.5;
  font-weight: 500;
}
.adapttable-nuxt
  dl
  > [data-adapttable-part="card-row"]
  > [data-adapttable-part="card-value"] {
  display: block;
  min-inline-size: 0;
  margin: 0;
  overflow-wrap: anywhere;
}
.adapttable-nuxt [data-adapttable-part="card-actions"] {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-start: 0.75rem;
  padding-block-start: 0.75rem;
  border-block-start: 1px solid
    color-mix(in srgb, currentColor 15%, transparent);
}
.adapttable-nuxt [data-adapttable-part="card"][data-selected] {
  outline: 2px solid var(--ui-primary);
  outline-offset: -2px;
}

.adapttable-nuxt
  [data-adapttable-part="card"]
  [data-adapttable-part="action-button"],
.adapttable-nuxt
  [data-adapttable-part="card"]
  [data-adapttable-part="row-actions-trigger"] {
  min-inline-size: 44px;
  min-block-size: 44px;
}
.adapttable-nuxt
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

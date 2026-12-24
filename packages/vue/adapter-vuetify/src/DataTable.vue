<script setup lang="ts" generic="TRow">
import "./styles.css";

import type {
  ColumnLayoutState,
  DataTableHandle,
  TableDensity,
} from "@adapttable/vue";
import {
  type DataTableProps,
  type DataTableSlots,
  DataTableSurfaceChrome,
  type DataTableSurfaceSlots,
  defaultConfirm,
  FULLSCREEN_MODEL,
  keepTableControls,
  keptAttrs,
  renderRequiredSlot,
  TABLE_PROP_DEFAULTS,
  type TableChromeSlots,
  useDataTableShell,
  useHostSlots,
  useTableSurface,
  withKitEnvironment,
} from "@adapttable/vue/adapter";
import { computed, h } from "vue";
import { VDefaultsProvider } from "vuetify/components/VDefaultsProvider";
import { VIcon } from "vuetify/components/VIcon";
import { VLocaleProvider } from "vuetify/components/VLocaleProvider";

import { provideClassNames } from "./classNamesContext";
import VuetifyInput from "./controls/VuetifyInput.vue";
import { VUETIFY_GROUP_ROW } from "./groupRowSlot";
import { useVuetifyLibrary } from "./libraryEnvironment";
import LoadingState from "./LoadingState.vue";
import { pagerControls } from "./pagination";
import { rowActionsControlKey } from "./rowActionsSlot";
import { VuetifyDesktop } from "./table/Desktop";
import { VuetifyMobile } from "./table/Mobile";
import { VuetifyEmpty, VuetifyError, VuetifyRefreshing } from "./table/states";
import { vuetifyTableControls } from "./tableControls";

defineOptions({ inheritAttrs: false });
const props = withDefaults(
  defineProps<DataTableProps<TRow>>(),
  TABLE_PROP_DEFAULTS
);
const emit = defineEmits<{
  "update:columnLayout": [layout: ColumnLayoutState];
  "update:density": [density: TableDensity];
}>();
const slots = defineSlots<DataTableSlots<TRow>>();
const { card, footer } = useHostSlots(slots);
const kit = useVuetifyLibrary(() => props.features);
const shell = useDataTableShell<TRow>(() =>
  withKitEnvironment(
    {
      ...props,
      footer: footer.value,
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
const { table } = shell;
const names = keptAttrs(() => props.classNames ?? {});
provideClassNames(() => names.value);
const fullscreen = shell.state.get(FULLSCREEN_MODEL);
/**
 * Where Vuetify mounts the overlays of the table's controls: in the table
 * while it is in fullscreen, where nothing else on the page is drawn.
 */
const overlayDefaults = computed(() => {
  const attach = fullscreen.value?.container;
  return attach
    ? { VDialog: { attach }, VMenu: { attach }, VTooltip: { attach } }
    : undefined;
});
const { attach, rootRef, scrollRef } = useTableSurface();
attach(shell);
defineExpose<DataTableHandle<TRow>>(shell.handle);

function controls(): TableChromeSlots<TRow> {
  return {
    ...vuetifyTableControls<TRow>(),
    RowActions: ({ controls: actions }) =>
      renderRequiredSlot(
        rowActionsControlKey<TRow>(),
        shell.slotFills.value,
        {
          controls: actions,
          layout: props.rowActionsLayout,
          label: table.labels.value.rowActionsMenu,
          classNames: names.value,
        },
        "AdaptTable: Vuetify row actions require rowActions() from @adapttable/vuetify/row-actions or rowPinning() from @adapttable/vuetify/row-pinning."
      ),
    GroupRow: (group) =>
      renderRequiredSlot(
        VUETIFY_GROUP_ROW,
        shell.slotFills.value,
        group,
        "AdaptTable: Vuetify grouping rows require grouping() from @adapttable/vuetify/grouping."
      ),
    card: card.value,
    cell: slots.cell,
    header: slots.header,
    headerActions: slots.headerActions,
    footer: slots.footer,
  };
}
/** One controls object while the host's slots stay the same. */
const tableControls = keepTableControls(controls);
function surfaceControls(): DataTableSurfaceSlots<TRow> {
  return {
    Search: ({ attrs, value, onChange, classNames }) =>
      h(
        "div",
        {
          "data-adapttable-part": "search-field",
          class: classNames.searchWrapper,
        },
        h(
          VuetifyInput,
          { attrs, value, type: "search", onChange },
          {
            "prepend-inner": () =>
              h(VIcon, {
                icon: [
                  "M9.5 3a6.5 6.5 0 1 0 3.98 11.64L19.84 21 21 19.84l-6.36-6.36A6.5 6.5 0 0 0 9.5 3m0 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9",
                ],
                "aria-hidden": "true",
                "data-adapttable-part": "search-icon",
                class: classNames.searchIcon,
              }),
          }
        )
      ),
    ...pagerControls,
    Loading: (loading) => h(LoadingState, loading),
    Empty: VuetifyEmpty,
    Error: VuetifyError,
    Refreshing: VuetifyRefreshing,
    Desktop: ({ model, classNames }) =>
      h(VuetifyDesktop<TRow>, {
        model,
        classNames,
        controls: tableControls(),
        density: shell.density.value,
      }),
    Mobile: ({ model, classNames }) =>
      h(VuetifyMobile<TRow>, {
        model,
        classNames,
        controls: tableControls(),
      }),
  };
}
</script>

<template>
  <VLocaleProvider :rtl="table.dir.value === 'rtl'" :locale="locale">
    <VDefaultsProvider :defaults="overlayDefaults">
      <DataTableSurfaceChrome
        v-bind="$attrs"
        class="adapttable-vuetify"
        :model="shell"
        :options="{
          ...props,
          searchable: props.searchable,
          classNames: names,
        }"
        :slots="surfaceControls()"
        :content="slots"
        :root-ref="rootRef"
        :scroll-ref="scrollRef"
      />
    </VDefaultsProvider>
  </VLocaleProvider>
</template>

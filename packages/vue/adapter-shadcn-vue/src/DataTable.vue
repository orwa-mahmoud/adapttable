<script setup lang="ts" generic="TRow">
import type {
  ColumnLayoutState,
  DataTableHandle,
  TableDensity,
} from "@adapttable/vue";
import {
  type DataTableProps,
  type DataTableSlots,
  DataTableSurfaceChrome,
  defaultConfirm,
  FULLSCREEN_MODEL,
  GROUP_ROW,
  keepTableControls,
  keptAttrs,
  provideDataTableClassNames,
  renderRequiredSlot,
  type TableChromeSlots,
  useDataTableShell,
  useHostSlots,
  useTableSurface,
  withKitEnvironment,
} from "@adapttable/vue/adapter";
import { ConfigProvider } from "reka-ui";
import { h } from "vue";

import { resolveShadcnClassNames } from "./classNames";
import { shadcnSelectionCheckbox } from "./controls";
import { provideShadcnPortalContainer } from "./lib/portal";
import { useShadcnLibrary } from "./libraryEnvironment";
import { rowActionsControlKey } from "./rows/slot";
import { shadcnSurfaceControls } from "./surfaceControls";
import { shadcnTableControls } from "./tableControls";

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
const { card, footer } = useHostSlots(slots);
const kit = useShadcnLibrary(() => props.features);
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
      footer: footer.value,
      confirm: props.confirm ?? defaultConfirm,
      onDensityChange: (value: TableDensity) => {
        props.onDensityChange?.(value);
        emit("update:density", value);
      },
      onColumnLayoutChange: (layout: ColumnLayoutState) =>
        emit("update:columnLayout", layout),
    },
    kit.value
  )
);
const names = keptAttrs(() => resolveShadcnClassNames(props.classNames));
provideDataTableClassNames(() => names.value);
const fullscreen = shell.state.get(FULLSCREEN_MODEL);
provideShadcnPortalContainer(() => fullscreen.value?.container);
function controls(): TableChromeSlots<TRow> {
  return {
    ...shadcnTableControls<TRow>(),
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
            [shadcnSelectionCheckbox(control)]
          )
        : shadcnSelectionCheckbox(control),
    RowActions: ({ controls }) =>
      renderRequiredSlot(
        rowActionsControlKey<TRow>(),
        shell.slotFills.value,
        {
          controls,
          layout: props.rowActionsLayout,
          label: shell.table.labels.value.rowActionsMenu,
          classNames: names.value,
        },
        "AdaptTable: shadcn-vue row actions require the kit rowActions feature."
      ),
    GroupRow: (group) =>
      renderRequiredSlot(
        GROUP_ROW,
        shell.slotFills.value,
        group,
        "AdaptTable: shadcn-vue grouping rows require the kit grouping feature."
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
const { attach, rootRef, scrollRef } = useTableSurface();
attach(shell);
defineExpose<DataTableHandle<TRow>>(shell.handle);
</script>

<template>
  <ConfigProvider :dir="shell.table.dir.value">
    <DataTableSurfaceChrome
      v-bind="$attrs"
      :model="shell"
      :options="{
        ...props,
        searchable,
        classNames: names,
      }"
      :slots="shadcnSurfaceControls(tableControls())"
      :content="slots"
      :root-ref="rootRef"
      :scroll-ref="scrollRef"
    />
  </ConfigProvider>
</template>

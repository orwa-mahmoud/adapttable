<script setup lang="ts" generic="TRow">
import "./styles.css";

import type {
  ColumnLayoutState,
  DataTableHandle,
  TableDensity,
} from "@adapttable/vue";
import {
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
import { h, mergeProps, useAttrs } from "vue";

import { naiveClassNames } from "./classNames";
import { provideNaiveOverlayContainer } from "./controls/overlayContainer";
import { naiveTableControls } from "./controls/table";
import { useNaiveLibrary } from "./libraryEnvironment";
import { rowActionsControlKey } from "./rowActionsSlot";
import { naiveSurfaceControls } from "./surface";
import { naiveDirection, useNaiveTableStyle } from "./theme";
import type { DataTableProps, DataTableSlots } from "./types";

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
const attrs = useAttrs();
const slots = defineSlots<DataTableSlots<TRow>>();
const { card, footer } = useHostSlots(slots);
const names = keptAttrs(() => naiveClassNames(props.classNames));
provideDataTableClassNames(() => names.value);
const kit = useNaiveLibrary(() => props.features);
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
const fullscreen = shell.state.get(FULLSCREEN_MODEL);
provideNaiveOverlayContainer(() => fullscreen.value?.container);
const { attach, rootRef, scrollRef } = useTableSurface();
attach(shell);
defineExpose<DataTableHandle<TRow>>(shell.handle);
const style = useNaiveTableStyle();
function controls(): TableChromeSlots<TRow> {
  return {
    ...naiveTableControls<TRow>(),
    RowActions: ({ controls: actions }) =>
      renderRequiredSlot(
        rowActionsControlKey<TRow>(),
        shell.slotFills.value,
        {
          controls: actions,
          layout: props.rowActionsLayout,
          label: shell.table.labels.value.rowActionsMenu,
          dir: shell.table.dir.value,
          classNames: names.value,
        },
        "AdaptTable: Naive UI row actions require rowActions() or rowPinning() from @adapttable/naive-ui."
      ),
    GroupRow: (group) =>
      renderRequiredSlot(
        GROUP_ROW,
        shell.slotFills.value,
        group,
        "AdaptTable Naive UI: grouped rows require the kit grouping contribution."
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
const Render = () =>
  naiveDirection(shell.table.dir.value, () =>
    h(DataTableSurfaceChrome<TRow>, {
      ...mergeProps(attrs, { class: "adapttable-naive", style: style.value }),
      model: shell,
      options: {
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
        classNames: names.value,
      },
      slots: naiveSurfaceControls(tableControls(), shell.density.value),
      content: slots,
      rootRef,
      scrollRef,
    })
  );
</script>

<template>
  <Render />
</template>

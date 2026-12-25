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
  featureRowControls,
  GROUP_ROW,
  keepTableControls,
  keptAttrs,
  provideDataTableClassNames,
  renderRequiredSlot,
  rowActionsControlKey,
  TABLE_PROP_DEFAULTS,
  type TableChromeSlots,
  useDataTableShell,
  useHostSlots,
  useTableSurface,
  withKitEnvironment,
} from "@adapttable/vue/adapter";

import { useQuasarLibrary } from "./libraryEnvironment";
import { quasarTableControls } from "./table/controls";
import { quasarSurfaceControls } from "./table/surface";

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
const kit = useQuasarLibrary(() => props.features);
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
const names = keptAttrs(() => props.classNames ?? {});
provideDataTableClassNames(() => names.value);
function controls(): TableChromeSlots<TRow> {
  return {
    ...quasarTableControls<TRow>(),
    ...featureRowControls(shell),
    RowActions: ({ controls: actions }) =>
      renderRequiredSlot(
        rowActionsControlKey<TRow>(),
        shell.slotFills.value,
        {
          controls: actions,
          layout: props.rowActionsLayout,
          label: shell.table.labels.value.rowActionsMenu,
          classNames: names.value,
        },
        "AdaptTable: Quasar row actions require rowActions() from @adapttable/quasar/row-actions or rowPinning() from @adapttable/quasar/row-pinning."
      ),
    GroupRow: (props) =>
      renderRequiredSlot(
        GROUP_ROW,
        shell.slotFills.value,
        props,
        "AdaptTable: Quasar group rows require grouping() from @adapttable/quasar/grouping."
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
  <DataTableSurfaceChrome
    v-bind="$attrs"
    class="adapttable-quasar"
    :model="shell"
    :options="{
      ...props,
      searchable: props.searchable,
      classNames: names,
    }"
    :slots="quasarSurfaceControls(tableControls())"
    :content="slots"
    :root-ref="rootRef"
    :scroll-ref="scrollRef"
  />
</template>

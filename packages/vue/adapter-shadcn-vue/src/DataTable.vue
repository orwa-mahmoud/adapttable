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
  FULLSCREEN_MODEL,
  GROUP_ROW,
  keepTableControls,
  keptAttrs,
  provideDataTableClassNames,
  renderRequiredSlot,
  TABLE_PROP_DEFAULTS,
  type TableChromeSlots,
  useDataTableShell,
  useHostSlots,
  useTableSurface,
  withKitEnvironment,
} from "@adapttable/vue/adapter";
import { ConfigProvider } from "reka-ui";

import { resolveShadcnClassNames } from "./classNames";
import { provideShadcnPortalContainer } from "./lib/portal";
import { useShadcnLibrary } from "./libraryEnvironment";
import { shadcnSurfaceControls } from "./surfaceControls";
import { shadcnTableControls } from "./tableControls";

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
const kit = useShadcnLibrary(() => props.features);
const shell = useDataTableShell<TRow>(() =>
  withKitEnvironment(
    {
      ...props,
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
    ...featureRowControls(shell, () => ({
      layout: props.rowActionsLayout,
      classNames: names.value,
    })),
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
        searchable: props.searchable,
        classNames: names,
      }"
      :slots="shadcnSurfaceControls(tableControls())"
      :content="slots"
      :root-ref="rootRef"
      :scroll-ref="scrollRef"
    />
  </ConfigProvider>
</template>

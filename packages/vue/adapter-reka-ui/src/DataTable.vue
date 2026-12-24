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
  defaultConfirm,
  FULLSCREEN_MODEL,
  GROUP_ROW,
  keepTableControls,
  keptAttrs,
  renderRequiredSlot,
  type TableChromeSlots,
  useDataTableShell,
  useHostSlots,
  useTableSurface,
  withKitEnvironment,
} from "@adapttable/vue/adapter";
import { ConfigProvider } from "reka-ui";
import { computed, h } from "vue";

import { provideRekaClasses } from "./context";
import { rekaButton } from "./controls/basic";
import { rekaSelectionCheckbox } from "./controls/checkbox";
import { provideRekaPortalContainer } from "./controls/portal";
import { useRekaLibrary } from "./libraryEnvironment";
import { rowActionsControlKey } from "./rowActionsSlot";
import { rekaSurfaceControls } from "./surfaceControls";
import {
  rekaColumnGroupToggle,
  rekaHierarchyControls,
  rekaResizeHandle,
} from "./tableControls";

// The binding owns the table state. This component only chooses Reka paint.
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
const content = defineSlots<DataTableSlots<TRow>>();
const { card, footer } = useHostSlots(content);
const kit = useRekaLibrary(() => props.features);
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
const names = keptAttrs(() => ({
  ...props.classNames,
  root: ["at-reka", props.classNames?.root].filter(Boolean).join(" "),
}));
provideRekaClasses(() => names.value);
const fullscreen = shell.state.get(FULLSCREEN_MODEL);
provideRekaPortalContainer(() => fullscreen.value?.container);
const options = computed(() => ({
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
}));
function controls(): TableChromeSlots<TRow> {
  return {
    SortButton: ({ attrs, content }) => rekaButton(attrs, content),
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
            [rekaSelectionCheckbox(control)]
          )
        : rekaSelectionCheckbox(control),
    ColumnGroupToggle: rekaColumnGroupToggle,
    ResizeHandle: rekaResizeHandle,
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
        "AdaptTable: Reka UI row actions require rowActions() or rowPinning() from @adapttable/reka-ui."
      ),
    ...rekaHierarchyControls<TRow>(),
    GroupRow: (control) =>
      renderRequiredSlot(
        GROUP_ROW,
        shell.slotFills.value,
        control,
        "AdaptTable: Reka group rows require grouping() from @adapttable/reka-ui/grouping."
      ),
    card: card.value,
    cell: content.cell,
    header: content.header,
    headerActions: content.headerActions,
    footer: content.footer,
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
      data-adapttable-kit="reka-ui"
      :model="shell"
      :options="options"
      :slots="rekaSurfaceControls(tableControls())"
      :content="content"
      :root-ref="rootRef"
      :scroll-ref="scrollRef"
    />
  </ConfigProvider>
</template>

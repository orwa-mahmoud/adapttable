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
  FULLSCREEN_MODEL,
  GROUP_ROW,
  keepTableControls,
  keptAttrs,
  renderFeatureSlot,
  type TableChromeSlots,
  useDataTableShell,
  withKitEnvironment,
} from "@adapttable/vue/adapter";
import {
  computed,
  getCurrentInstance,
  onBeforeUnmount,
  onBeforeUpdate,
  shallowRef,
  watch,
} from "vue";

import { useArkConfirm } from "./arkConfirm";
import { provideArkClasses } from "./context";
import { arkButton } from "./controls/basic";
import { arkSelectionCheckbox } from "./controls/checkbox";
import { ArkLocale } from "./controls/direction";
import { provideArkPortalContainer } from "./controls/portal";
import { useArkLibrary } from "./libraryEnvironment";
import { ROW_ACTIONS_CONTROL, rowActionsControlKey } from "./rowActionsSlot";
import { arkSurfaceControls } from "./surfaceControls";
import {
  arkColumnGroupToggle,
  arkHierarchyControls,
  arkResizeHandle,
} from "./tableControls";

// The binding owns the table state. This component only chooses Ark paint.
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
const card = shallowRef(content.card);
const footer = shallowRef(content.footer);
onBeforeUpdate(() => {
  card.value = content.card;
  footer.value = content.footer;
});
const kit = useArkLibrary(() => props.features);
const appContext = getCurrentInstance()?.appContext;
const rootElement = shallowRef<HTMLElement | null>(null);
const confirmRequest = useArkConfirm(() => ({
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
      footer: footer.value,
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
const names = keptAttrs(() => ({
  ...props.classNames,
  root: ["adapttable-ark-ui", props.classNames?.root].filter(Boolean).join(" "),
}));
provideArkClasses(() => names.value);
const fullscreen = shell.state.get(FULLSCREEN_MODEL);
provideArkPortalContainer(() => fullscreen.value?.container);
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
    SortButton: ({ attrs, content }) => arkButton(attrs, content),
    // Ark's checkbox is its own label, so a card's touch target is that label.
    SelectionCheckbox: (control) =>
      arkSelectionCheckbox(
        control,
        shell.table.isMobile.value
          ? { class: "adapttable-ark-ui-checkbox-touch" }
          : undefined
      ),
    ColumnGroupToggle: arkColumnGroupToggle,
    ResizeHandle: arkResizeHandle,
    RowActions: ({ controls: actions }) => {
      if (!shell.slotFills.value.get(ROW_ACTIONS_CONTROL.id)?.length)
        throw new Error(
          "AdaptTable: Ark UI row actions require rowActions() or rowPinning() from @adapttable/vue-ark-ui."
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
    ...arkHierarchyControls<TRow>(),
    GroupRow: (control) => {
      if (!shell.slotFills.value.get(GROUP_ROW.id)?.length)
        throw new Error(
          "AdaptTable: Ark group rows require grouping() from @adapttable/vue-ark-ui/grouping."
        );
      return renderFeatureSlot(GROUP_ROW, shell.slotFills.value, control);
    },
    card: card.value,
    cell: content.cell,
    header: content.header,
    headerActions: content.headerActions,
    footer: content.footer,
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
const scrollElement = shallowRef<HTMLElement | null>(null);
const surface = {
  rootElement: () => rootElement.value,
  scrollElement: () => scrollElement.value,
};
watch([rootElement, scrollElement], () => shell.setSurface(surface), {
  immediate: true,
  flush: "sync",
});
onBeforeUnmount(() => shell.setSurface(null));
const rootRef = (element: HTMLElement | null) => {
  rootElement.value = element;
};
const scrollRef = (element: HTMLElement | null) => {
  scrollElement.value = element;
};
defineExpose<DataTableHandle<TRow>>(shell.handle);
</script>

<template>
  <ArkLocale :dir="shell.table.dir.value" :locale="props.locale">
    <DataTableSurfaceChrome
      v-bind="$attrs"
      data-adapttable-kit="@ark-ui/vue"
      :model="shell"
      :options="options"
      :slots="arkSurfaceControls(tableControls())"
      :content="content"
      :root-ref="rootRef"
      :scroll-ref="scrollRef"
    />
  </ArkLocale>
</template>

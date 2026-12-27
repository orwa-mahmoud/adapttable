<script setup lang="ts" generic="TRow">
import {
  FilterHeaderChrome as FilterHeaderRowChrome,
  type FilterHeaderRowProps,
  type FilterHeaderRowSlots,
  HEADER_ROW_PROP_DEFAULTS,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import VuesticFilterHeaderControl from "./VuesticFilterHeaderControl.vue";

defineOptions({ name: "VuesticFilterHeaderRow" });
const props = withDefaults(
  defineProps<FilterHeaderRowProps<TRow>>(),
  HEADER_ROW_PROP_DEFAULTS
);
const controls: FilterHeaderRowSlots<TRow> = {
  Control: (control) => h(VuesticFilterHeaderControl<TRow>, { ...control }),
};
const Render = () =>
  FilterHeaderRowChrome({
    ...props,
    controls,
  });
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template>
  <Render />
</template>

<script setup lang="ts" generic="TRow">
import {
  FilterHeaderChrome as FilterHeaderRowChrome,
  type FilterHeaderRowProps,
  type FilterHeaderRowSlots,
  HEADER_ROW_PROP_DEFAULTS,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import NativeFilterHeaderControl from "./NativeFilterHeaderControl.vue";

defineOptions({ name: "NativeFilterHeaderRow" });
const props = withDefaults(
  defineProps<FilterHeaderRowProps<TRow>>(),
  HEADER_ROW_PROP_DEFAULTS
);
const controls: FilterHeaderRowSlots<TRow> = {
  Control: (control) => h(NativeFilterHeaderControl<TRow>, { ...control }),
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

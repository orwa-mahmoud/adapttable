<script setup lang="ts" generic="TRow">
import {
  FilterHeaderChrome,
  type FilterHeaderRowProps,
  type FilterHeaderRowSlots,
  HEADER_ROW_PROP_DEFAULTS,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import VuetifyFilterHeaderControl from "./VuetifyFilterHeaderControl.vue";

defineOptions({ name: "VuetifyFilterHeaderRow" });
const props = withDefaults(
  defineProps<FilterHeaderRowProps<TRow>>(),
  HEADER_ROW_PROP_DEFAULTS
);
const controls: FilterHeaderRowSlots<TRow> = {
  Control: (control) => h(VuetifyFilterHeaderControl<TRow>, { ...control }),
};
const Render = () =>
  FilterHeaderChrome({
    ...props,
    controls,
  });
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template>
  <Render />
</template>

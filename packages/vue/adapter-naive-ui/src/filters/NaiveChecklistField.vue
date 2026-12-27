<script setup lang="ts" generic="TRow">
import {
  type FilterFieldOptions,
  filterFieldset,
  filterLabel,
  useDataTableClassNames,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import NaiveChecklistFilter from "./NaiveChecklistFilter.vue";

defineOptions({ name: "NaiveChecklistField" });
const props = defineProps<FilterFieldOptions<TRow>>();
const names = useDataTableClassNames();
const Render = () =>
  filterFieldset(
    filterLabel(props.def),
    names.value,
    h(NaiveChecklistFilter<TRow>, {
      def: props.def,
      source: props.source,
      labels: props.labels,
      classNames: names.value,
    })
  );
Render.props = [] as string[];
</script>

<template><Render /></template>

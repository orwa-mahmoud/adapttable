<script setup lang="ts" generic="TRow">
import {
  type FilterFieldOptions,
  filterFieldset,
  filterLabel,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { useHeadlessClasses } from "../context";
import ChecklistFilter from "./ChecklistFilter.vue";

const props = defineProps<FilterFieldOptions<TRow>>();
const names = useHeadlessClasses();
const Render = () =>
  filterFieldset(
    filterLabel(props.def),
    names.value,
    h(ChecklistFilter<TRow>, {
      def: props.def,
      source: props.source,
      labels: props.labels,
      classNames: names.value,
    })
  );
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>

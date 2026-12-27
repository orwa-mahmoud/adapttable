<script setup lang="ts" generic="TRow">
import {
  type FilterFieldOptions,
  filterFieldset,
  filterLabel,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { useClassNames } from "../classNamesContext";
import { VuetifyChecklistFilter } from "./VuetifyChecklistFilter";

defineOptions({ name: "VuetifyChecklistField" });
const props = defineProps<FilterFieldOptions<TRow>>();
const names = useClassNames();
const Render = () =>
  filterFieldset(
    filterLabel(props.def),
    names.value,
    h(VuetifyChecklistFilter<TRow>, {
      def: props.def,
      source: props.source,
      labels: props.labels,
      classNames: names.value,
    })
  );
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template>
  <Render />
</template>

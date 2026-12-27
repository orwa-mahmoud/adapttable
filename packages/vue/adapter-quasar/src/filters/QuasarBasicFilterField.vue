<script setup lang="ts" generic="TRow">
import {
  type DataTableClassNames,
  FilterFieldChrome,
  type FilterFieldOptions,
  type FilterFieldPart,
  type FilterFieldSlots,
  useDataTableClassNames,
  useFilterFieldWith,
} from "@adapttable/vue/adapter";

import { createQuasarFilterSlots } from "./quasarFilterSlots";
const props = defineProps<
  FilterFieldOptions<TRow> & {
    /** The widget kinds this field can draw. */
    parts: readonly FilterFieldPart[];
    /**
     * The controls the field draws with. A field that can hold a date passes
     * the ones with Quasar's date field.
     */
    draw?: (names: () => DataTableClassNames) => FilterFieldSlots;
  }
>();
const names = useDataTableClassNames();
const controls = (props.draw ?? createQuasarFilterSlots)(() => names.value);
const model = useFilterFieldWith(() => props, props.parts);
const Render = () =>
  FilterFieldChrome({ model: model.value, controls, classNames: names.value });
const renderProps: string[] = [];
Render.props = renderProps;
</script>
<template><Render /></template>

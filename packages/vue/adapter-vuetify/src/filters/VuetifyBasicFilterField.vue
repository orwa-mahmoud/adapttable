<script setup lang="ts" generic="TRow">
import {
  FilterFieldChrome,
  type FilterFieldOptions,
  type FilterFieldPart,
  type FilterFieldSlots,
  useFilterFieldWith,
} from "@adapttable/vue/adapter";

import { useClassNames } from "../classNamesContext";
import type { DataTableClassNames } from "../types";
import { filterControls } from "./filterControls";

defineOptions({ name: "VuetifyBasicFilterField" });
const props = defineProps<
  FilterFieldOptions<TRow> & {
    /** The widget kinds this field can draw. */
    parts: readonly FilterFieldPart[];
    /**
     * The controls the field draws with. A field that can hold a date passes
     * the ones with Vuetify's date field.
     */
    draw?: (names: () => DataTableClassNames) => FilterFieldSlots;
  }
>();
const names = useClassNames();
const model = useFilterFieldWith(() => props, props.parts);
const controls = (props.draw ?? filterControls)(() => names.value);
const Render = () =>
  FilterFieldChrome({ model: model.value, controls, classNames: names.value });
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template>
  <Render />
</template>

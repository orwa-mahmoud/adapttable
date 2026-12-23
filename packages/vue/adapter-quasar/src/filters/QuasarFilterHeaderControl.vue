<script setup lang="ts" generic="TRow">
import {
  FilterHeaderControlChrome,
  type FilterHeaderControlOptions,
  type FilterHeaderSlots,
  useFilterHeaderControl,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import QuasarDateInput from "../controls/QuasarDateInput.vue";
import QuasarInput from "../controls/QuasarInput.vue";
import QuasarSelect from "../controls/QuasarSelect.vue";
import QuasarHeaderMulti from "./QuasarHeaderMulti.vue";
const { closeOnSelect = undefined, ...props } =
  defineProps<FilterHeaderControlOptions<TRow>>();
const model = useFilterHeaderControl(() => ({ ...props, closeOnSelect }));
const controls: FilterHeaderSlots = {
  Search: (control) =>
    h(QuasarInput, {
      control: {
        ...control,
        type: "search",
        attrs: {
          dir: props.dir,
          "data-adapttable-part": "filter-header-input",
          class: control.className,
          placeholder: control.placeholder,
        },
      },
    }),
  Select: (control) =>
    h(QuasarSelect, {
      control: {
        ...control,
        attrs: {
          dir: props.dir,
          "data-adapttable-part": "filter-header-input",
          class: control.className,
        },
      },
    }),
  Range: (control) => {
    const field = {
      ...control,
      attrs: {
        dir: props.dir,
        "data-adapttable-part": "filter-header-input",
      },
    };
    return control.type === "date"
      ? h(QuasarDateInput, { control: field })
      : h(QuasarInput, { control: field });
  },
  Multi: (control) =>
    h(QuasarHeaderMulti, { ...control, key: props.def.key, dir: props.dir }),
};
const Render = () =>
  FilterHeaderControlChrome({ model: model.value, controls });
const renderProps: string[] = [];
Render.props = renderProps;
</script>
<template><Render /></template>

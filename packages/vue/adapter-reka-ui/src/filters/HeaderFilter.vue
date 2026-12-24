<script setup lang="ts" generic="TRow">
import {
  HeaderFilterChrome,
  type HeaderFilterChromeSlots,
  type HeaderFilterOptions,
  headerFilterTrigger,
  useHeaderFilter,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { useRekaClasses } from "../context";
import { rekaButton } from "../controls/basic";
import { RekaSurface } from "../controls/RekaSurface";
import FilterField from "./FilterField.vue";

const { closeOnSelect = undefined, ...props } =
  defineProps<HeaderFilterOptions<TRow>>();
const names = useRekaClasses();
const model = useHeaderFilter(() => ({ ...props, closeOnSelect }));
const controls: HeaderFilterChromeSlots<TRow> = {
  Trigger: (control) => headerFilterTrigger(control, names.value, rekaButton),
  Field: (control) => h(FilterField<TRow>, { ...control }),
  Popover: (control) =>
    h(RekaSurface, { ...control, modal: false, part: "filter-header-cell" }),
};
const Render = () => HeaderFilterChrome({ model: model.value, controls });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>

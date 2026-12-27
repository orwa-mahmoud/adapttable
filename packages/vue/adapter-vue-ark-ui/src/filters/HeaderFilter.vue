<script setup lang="ts" generic="TRow">
import {
  HeaderFilterChrome,
  type HeaderFilterChromeSlots,
  type HeaderFilterOptions,
  headerFilterTrigger,
  useHeaderFilter,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { useArkClasses } from "../context";
import { ArkSurface } from "../controls/ArkSurface";
import { arkButton } from "../controls/basic";
import FilterField from "./FilterField.vue";

const { closeOnSelect = undefined, ...props } =
  defineProps<HeaderFilterOptions<TRow>>();
const names = useArkClasses();
const model = useHeaderFilter(() => ({ ...props, closeOnSelect }));
const controls: HeaderFilterChromeSlots<TRow> = {
  Trigger: (control) => headerFilterTrigger(control, names.value, arkButton),
  Field: (control) => h(FilterField<TRow>, { ...control }),
  Popover: (control) =>
    h(ArkSurface, { ...control, modal: false, part: "filter-header-cell" }),
};
const Render = () => HeaderFilterChrome({ model: model.value, controls });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>

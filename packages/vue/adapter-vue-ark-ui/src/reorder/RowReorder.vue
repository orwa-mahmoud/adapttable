<script setup lang="ts" generic="TRow">
import {
  RowReorderChrome,
  type RowReorderControlProps,
} from "@adapttable/vue/adapter/row-reorder";

import { useArkClasses } from "../context";
import { arkReorderControls } from "./controls";

const props = defineProps<RowReorderControlProps<TRow>>();
const names = useArkClasses();
const Render = () =>
  RowReorderChrome({
    ...props,
    classNames: names.value,
    slots: arkReorderControls,
  });
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template><Render /></template>

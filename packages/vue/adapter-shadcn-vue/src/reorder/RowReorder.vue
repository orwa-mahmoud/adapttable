<script setup lang="ts" generic="TRow">
import { useDataTableClassNames } from "@adapttable/vue/adapter";
import {
  RowReorderChrome,
  type RowReorderControlProps,
} from "@adapttable/vue/adapter/row-reorder";

import { shadcnReorderControls } from "./controls";

const props = defineProps<RowReorderControlProps<TRow>>();
const names = useDataTableClassNames();
const Render = () =>
  RowReorderChrome({
    ...props,
    classNames: names.value,
    slots: shadcnReorderControls,
  });
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template><Render /></template>

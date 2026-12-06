<script setup lang="ts" generic="TRow">
import { useDataTableClassNames } from "@adapttable/vue/adapter";
import {
  RowReorderChrome,
  type RowReorderControlProps,
} from "@adapttable/vue/adapter/row-reorder";

import { naiveReorderControls } from "./naiveReorderControls";

const props = defineProps<RowReorderControlProps<TRow>>();
const names = useDataTableClassNames();
const Render = () =>
  RowReorderChrome({
    ...props,
    classNames: { ...names.value },
    slots: naiveReorderControls,
  });

// Declare no props so Vue forwards all root attributes, including id and data-*.
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template>
  <Render />
</template>

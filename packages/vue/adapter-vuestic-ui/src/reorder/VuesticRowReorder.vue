<script setup lang="ts" generic="TRow">
import {
  RowReorderChrome,
  type RowReorderControlProps,
} from "@adapttable/vue/adapter/row-reorder";

import { useClassNames } from "../classNamesContext";
import { vuesticReorderControls } from "./vuesticReorderControls";

const props = defineProps<RowReorderControlProps<TRow>>();
const names = useClassNames();
const Render = () =>
  RowReorderChrome({
    ...props,
    classNames: { ...names.value },
    slots: vuesticReorderControls,
  });

// Declare no props so Vue forwards all root attributes, including id and data-*.
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template>
  <Render />
</template>

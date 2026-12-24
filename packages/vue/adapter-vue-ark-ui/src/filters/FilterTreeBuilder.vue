<script setup lang="ts" generic="TRow">
import {
  type FilterTreeBuilderProps,
  FilterTreeChrome,
  filterTreeControls,
  filterTreeDisclosure,
  useFilterTreeModel,
} from "@adapttable/vue/adapter";
import {
  CollapsibleContent,
  CollapsibleRoot,
  CollapsibleTrigger,
} from "@ark-ui/vue";
import { ark } from "@ark-ui/vue/factory";

import { arkButton, arkInput } from "../controls/basic";
import { arkSelect } from "../controls/select";

const {
  defaultExpanded = undefined,
  labels = undefined,
  classNames = undefined,
  registry = undefined,
  ...props
} = defineProps<FilterTreeBuilderProps<TRow>>();
const model = useFilterTreeModel(() => ({
  ...props,
  defaultExpanded,
  labels,
  classNames,
  registry,
}));
const controls = filterTreeControls({
  label: ark.label,
  button: arkButton,
  input: arkInput,
  select: arkSelect,
  Disclosure: filterTreeDisclosure(
    {
      root: CollapsibleRoot,
      trigger: CollapsibleTrigger,
      content: CollapsibleContent,
    },
    "adapttable-ark-ui-button"
  ),
});
const Render = () => FilterTreeChrome({ model: model.value, controls });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>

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
  Label,
} from "reka-ui";

import { rekaButton, rekaInput } from "../controls/basic";
import { rekaSelect } from "../controls/select";

const {
  defaultExpanded = undefined,
  labels = undefined,
  classNames = undefined,
  registry = undefined,
  ...props
} = defineProps<{
  defs: FilterTreeBuilderProps<TRow>["defs"];
  source: FilterTreeBuilderProps<TRow>["source"];
  labels?: NonNullable<FilterTreeBuilderProps<TRow>["labels"]>;
  classNames?: NonNullable<FilterTreeBuilderProps<TRow>["classNames"]>;
  registry?: NonNullable<FilterTreeBuilderProps<TRow>["registry"]>;
  defaultExpanded?: boolean;
}>();
const model = useFilterTreeModel(() => ({
  ...props,
  defaultExpanded,
  labels,
  classNames,
  registry,
}));
const controls = filterTreeControls({
  label: Label,
  button: rekaButton,
  input: rekaInput,
  select: rekaSelect,
  Disclosure: filterTreeDisclosure(
    {
      root: CollapsibleRoot,
      trigger: CollapsibleTrigger,
      content: CollapsibleContent,
    },
    "at-reka-button"
  ),
});
const Render = () => FilterTreeChrome({ model: model.value, controls });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>

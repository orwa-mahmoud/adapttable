<script setup lang="ts" generic="TRow">
import {
  type FilterTreeBuilderProps,
  FilterTreeChrome,
  filterTreeControls,
  useFilterTreeModel,
} from "@adapttable/vue/adapter";

import { headlessButton, headlessInput } from "../controls/basic";
import { headlessDisclosure } from "../controls/disclosure";
import { HeadlessLabel } from "../controls/primitive";
import { headlessSelect } from "../controls/select";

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
  label: HeadlessLabel,
  button: headlessButton,
  input: headlessInput,
  select: headlessSelect,
  Disclosure: headlessDisclosure,
});
const Render = () => FilterTreeChrome({ model: model.value, controls });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>

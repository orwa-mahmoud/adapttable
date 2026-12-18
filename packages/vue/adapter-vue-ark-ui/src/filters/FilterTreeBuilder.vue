<script setup lang="ts" generic="TRow">
import {
  type FilterTreeBuilderProps,
  FilterTreeChrome,
  type FilterTreeSlots,
  useFilterTreeModel,
} from "@adapttable/vue/adapter";
import {
  CollapsibleContent,
  CollapsibleRoot,
  CollapsibleTrigger,
} from "@ark-ui/vue";
import { ark } from "@ark-ui/vue/factory";
import { h, type VNodeChild } from "vue";

import { arkButton, arkInput } from "../controls/basic";
import { arkSelect } from "../controls/select";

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
const controls: FilterTreeSlots<VNodeChild> = {
  Select: (control) =>
    h(
      ark.label,
      { class: control.fieldClassName, "data-adapttable-part": "filter-field" },
      {
        default: () => [
          h(
            "span",
            {
              class: control.labelClassName,
              "data-adapttable-part": "filter-label",
            },
            control.label
          ),
          arkSelect({
            ...control,
            attrs: {
              "aria-label": control.label,
              class: control.className,
              "data-adapttable-part": control.part,
            },
          }),
        ],
      }
    ),
  Input: (control) =>
    h(
      ark.label,
      { class: control.fieldClassName, "data-adapttable-part": "filter-field" },
      {
        default: () => [
          h(
            "span",
            {
              class: control.labelClassName,
              "data-adapttable-part": "filter-label",
            },
            control.label
          ),
          arkInput({
            ...control,
            attrs: {
              "aria-label": control.label,
              class: control.className,
              "data-adapttable-part": "filter-input",
            },
          }),
        ],
      }
    ),
  Button: (control) =>
    arkButton(
      {
        class: control.className,
        "data-adapttable-part": control.part,
        onClick: control.onClick,
      },
      control.label
    ),
  Disclosure: (control) =>
    h(
      CollapsibleRoot,
      {
        open: control.expanded,
        "onUpdate:open": control.onExpandedChange,
        "data-adapttable-part": "filter-tree",
        class: control.className,
      },
      {
        default: () => [
          h(
            CollapsibleTrigger,
            {
              "data-adapttable-part": "filter-tree-summary",
              class: ["adapttable-ark-ui-button", control.summaryClassName],
            },
            { default: () => control.label }
          ),
          h(CollapsibleContent, null, { default: () => control.children }),
        ],
      }
    ),
};
const Render = () => FilterTreeChrome({ model: model.value, controls });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>

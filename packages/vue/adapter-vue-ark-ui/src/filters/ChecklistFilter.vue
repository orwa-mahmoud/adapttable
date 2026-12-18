<script setup lang="ts" generic="TRow">
import {
  ChecklistChrome,
  type ChecklistFilterProps,
  type ChecklistSlots,
  useChecklistModel,
} from "@adapttable/vue/adapter";
import { h, type VNodeChild } from "vue";

import { arkButton, arkInput } from "../controls/basic";
import { arkCheckbox } from "../controls/checkbox";

const props = defineProps<{
  def: ChecklistFilterProps<TRow>["def"];
  source: ChecklistFilterProps<TRow>["source"];
  labels?: NonNullable<ChecklistFilterProps<TRow>["labels"]>;
  classNames?: NonNullable<ChecklistFilterProps<TRow>["classNames"]>;
}>();
const model = useChecklistModel(() => props);
const controls: ChecklistSlots<VNodeChild> = {
  Search: (control) =>
    arkInput({
      ...control,
      type: "search",
      attrs: {
        "aria-label": control.label,
        "data-adapttable-part": "filter-checklist-search",
        class: control.className,
      },
    }),
  Button: (control) => arkButton({ onClick: control.onClick }, control.label),
  Checkbox: (control) =>
    arkCheckbox({
      ...control,
      attrs: { "aria-label": control.label },
      root: {
        "data-adapttable-part": "filter-checkbox",
        class: ["adapttable-ark-ui-checkbox-label", control.className],
      },
      label: () => [
        control.label,
        h(
          "span",
          {
            "data-adapttable-part": "filter-checklist-count",
            class: control.countClassName,
          },
          control.count
        ),
      ],
    }),
};
const Render = () => ChecklistChrome({ model: model.value, controls });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>

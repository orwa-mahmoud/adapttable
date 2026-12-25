<script setup lang="ts" generic="TRow">
import {
  cellEditorControl,
  type EditableCellEditorProps,
  readMultiDraft,
  useChoiceEditor,
  useTargetAttrs,
} from "@adapttable/vue/adapter";
import { ListboxContent, ListboxItem, ListboxRoot, Primitive } from "reka-ui";
import { h } from "vue";

import { useRekaClasses } from "../context";
import { rekaInput } from "../controls/basic";
import { rekaCheckbox } from "../controls/checkbox";
import { rekaSelect } from "../controls/select";

const props = defineProps<{ control: EditableCellEditorProps<TRow> }>();
const names = useRekaClasses();
// The vendor popup's visibility is never a second editing controller.
const choice = useChoiceEditor(() => props.control);
const option = (item: { value: string; label: string }) =>
  h(
    ListboxItem,
    { key: item.value, value: item.value, class: "at-reka-listbox-item" },
    { default: () => item.label }
  );
const options = () => props.control.controller.selectOptions.map(option);
const listAttrs = useTargetAttrs(() => ({
  ...props.control.attrs,
  ref: props.control.editorRef,
  class: ["at-reka-listbox", names.value.editCellEditor],
}));
const listTarget = () =>
  h(Primitive, { ...listAttrs(), as: "div" }, { default: options });
const listContent = () =>
  h(
    ListboxContent,
    {
      asChild: true,
      onKeydown: props.control.onKeyDown,
      onFocusout: choice.onListBlur,
    },
    { default: listTarget }
  );
const multi = () =>
  h(
    ListboxRoot,
    {
      multiple: true,
      modelValue: readMultiDraft(props.control.controller.draft),
      "onUpdate:modelValue": choice.onListChange,
    },
    { default: listContent }
  );
const Render = () =>
  cellEditorControl(props.control, names.value.editCellEditor, choice, {
    input: rekaInput,
    checkbox: rekaCheckbox,
    select: rekaSelect,
    multiSelect: multi,
  });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>

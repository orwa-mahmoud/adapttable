<script setup lang="ts" generic="TRow">
import {
  cellEditorControl,
  type EditableCellEditorProps,
  readMultiDraft,
  useChoiceEditor,
} from "@adapttable/vue/adapter";
import { Listbox, ListboxOption, ListboxOptions } from "@headlessui/vue";
import { h } from "vue";

import { useHeadlessClasses } from "../context";
import { headlessInput } from "../controls/basic";
import { headlessCheckbox } from "../controls/checkbox";
import { headlessSelect } from "../controls/select";
import { headlessTarget, useTargetAttrs } from "../controls/target";

const props = defineProps<{ control: EditableCellEditorProps<TRow> }>();
const names = useHeadlessClasses();
// The vendor popup's visibility is never a second editing controller.
const choice = useChoiceEditor(() => props.control);
const option = (item: { value: string; label: string }) =>
  h(
    ListboxOption,
    { key: item.value, value: item.value, class: "at-headless-listbox-item" },
    { default: () => item.label }
  );
const options = () => props.control.controller.selectOptions.map(option);
const listAttrs = useTargetAttrs(() => ({
  ...props.control.attrs,
  ref: props.control.editorRef,
  class: ["at-headless-listbox", names.value.editCellEditor],
}));
const listContent = () =>
  headlessTarget(
    ListboxOptions,
    {
      ...listAttrs(),
      static: true,
      onKeydown: props.control.onKeyDown,
      onFocusout: choice.onListBlur,
    },
    { default: options }
  );
const multi = () =>
  h(
    Listbox,
    {
      multiple: true,
      modelValue: readMultiDraft(props.control.controller.draft),
      "onUpdate:modelValue": choice.onListChange,
    },
    { default: listContent }
  );
const Render = () =>
  cellEditorControl(props.control, names.value.editCellEditor, choice, {
    input: headlessInput,
    checkbox: headlessCheckbox,
    select: headlessSelect,
    multiSelect: multi,
  });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>

<script setup lang="ts" generic="TRow">
import {
  EditableCellChrome,
  editableCellControls,
  useEditableCellModel,
  type VueEditableCellProps,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { useClassNames } from "../classNamesContext";
import { elementButton } from "../controls/button";
import ElementCellEditor from "./ElementCellEditor";

defineOptions({ name: "ElementEditableCell" });
const props = defineProps<VueEditableCellProps<TRow>>();
const names = useClassNames();
const model = useEditableCellModel(() => props);
const controls = editableCellControls<TRow>(
  () => names.value,
  () => model.value,
  {
    button: elementButton,
    valueClass: "adapttable-element-edit-value",
    valueAttrs: { text: true },
    editor: (control) =>
      h(ElementCellEditor<TRow>, {
        ...control,
        className: names.value.editCellEditor,
      }),
  }
);
const Render = () =>
  EditableCellChrome({ model: model.value, classNames: names.value, controls });
const renderProps: string[] = [];
Render.props = renderProps;
</script>

<template><Render /></template>

<style>
.el-button.adapttable-element-edit-value {
  justify-content: start;
  inline-size: 100%;
  min-inline-size: 0;
  block-size: auto;
  padding: 0;
  border: 0;
  color: inherit;
  font: inherit;
  text-align: inherit;
  white-space: normal;
  overflow-wrap: anywhere;
  cursor: text;
}
.el-button.adapttable-element-edit-value > span {
  min-inline-size: 0;
}
</style>

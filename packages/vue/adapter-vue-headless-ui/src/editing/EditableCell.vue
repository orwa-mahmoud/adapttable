<script setup lang="ts" generic="TRow">
import {
  EditableCellChrome,
  editableCellControls,
  useEditableCellModel,
  type VueEditableCellProps,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { useHeadlessClasses } from "../context";
import { headlessButton } from "../controls/basic";
import CellEditor from "./CellEditor.vue";

const props = defineProps<VueEditableCellProps<TRow>>();
const names = useHeadlessClasses();
const model = useEditableCellModel(() => props);
const controls = editableCellControls<TRow>(
  () => names.value,
  () => model.value,
  {
    button: headlessButton,
    valueClass: "at-headless-edit-value",
    editor: (control) => h(CellEditor<TRow>, { control }),
  }
);
const Render = () =>
  EditableCellChrome({ model: model.value, controls, classNames: names.value });
Render.props = [] as string[];
</script>

<template>
  <Render />
</template>

<style>
.at-headless-button.at-headless-edit-value {
  justify-content: start;
  inline-size: 100%;
  min-inline-size: 0;
  min-block-size: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: inherit;
  white-space: normal;
  overflow-wrap: anywhere;
  cursor: text;
}
</style>

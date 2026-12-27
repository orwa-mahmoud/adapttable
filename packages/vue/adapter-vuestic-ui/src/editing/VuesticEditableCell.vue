<script setup lang="ts" generic="TRow">
import {
  EditableCellChrome,
  editableCellControls,
  useEditableCellModel,
  type VueEditableCellProps,
} from "@adapttable/vue/adapter";
import { h } from "vue";

import { useClassNames } from "../classNamesContext";
import { vuesticButton } from "../controls/button";
import VuesticCellEditor from "./VuesticCellEditor";

defineOptions({ name: "VuesticEditableCell" });
const props = defineProps<VueEditableCellProps<TRow>>();
const names = useClassNames();
const model = useEditableCellModel(() => props);
const controls = editableCellControls<TRow>(
  () => names.value,
  () => model.value,
  {
    button: vuesticButton,
    valueClass: "adapttable-vuestic-ui-edit-value",
    // A cell's value reads as the surface's text, not as a link.
    valueAttrs: { text: true, textColor: "textPrimary" },
    editor: (control) =>
      h(VuesticCellEditor<TRow>, {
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
.va-button.adapttable-vuestic-ui-edit-value {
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
  overflow-wrap: break-word;
  cursor: text;
}
/* The value keeps the cell's type and starts where plain cells do; Vuestic UI
 * sets a button's type and padding on its content. */
.va-button.adapttable-vuestic-ui-edit-value .va-button__content {
  padding-inline: 0;
  min-inline-size: 0;
  font: inherit;
}
</style>

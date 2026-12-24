<script setup lang="ts" generic="TRow">
import {
  EditableCellChrome,
  type EditableCellChromeSlots,
  editableCustomControl,
  useEditableCellModel,
  type VueEditableCellProps,
} from "@adapttable/vue/adapter";
import { Fragment, h, type VNodeChild } from "vue";

import { useClassNames } from "../classNamesContext";
import { vuesticButton } from "../controls/button";
import VuesticCellEditor from "./VuesticCellEditor";

defineOptions({ name: "VuesticEditableCell" });
const props = defineProps<VueEditableCellProps<TRow>>();
const names = useClassNames();
const model = useEditableCellModel(() => props);
const controls: EditableCellChromeSlots<TRow> = {
  Activate: (control) =>
    vuesticButton(
      {
        title: control.title,
        text: true,
        // A cell's value reads as the surface's text, not as a link.
        textColor: "textPrimary",
        "aria-description": control.title,
        class: [
          "adapttable-vuestic-ui-edit-value",
          control.className,
          names.value.editCellActivate,
        ],
        ref: control.activateRef,
        "data-adapttable-part": "edit-cell-activate",
        "data-save-status": control.saveStatus,
        "data-dirty": control.dirty ? "" : undefined,
        onClick: control.onClick,
        onDblclick: control.onDoubleClick,
        onKeydown: control.onKeyDown,
      },
      control.display
    ),
  Editor: (control) => {
    const editor = control.controller.editor;
    if (editor && typeof editor === "object" && editor.type === "custom")
      return h(Fragment, [
        editor.render(editableCustomControl(model.value)) as VNodeChild,
      ]);
    return h(VuesticCellEditor<TRow>, {
      ...control,
      className: names.value.editCellEditor,
    });
  },
  Button: (control) =>
    vuesticButton(
      {
        class: [
          control.className,
          control.part === "edit-cell-rollback"
            ? names.value.editCellRollback
            : names.value.editCellConflictButton,
        ],
        "data-adapttable-part": control.part,
        onMousedown: control.onMouseDown,
        onClick: control.onClick,
      },
      control.label
    ),
};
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

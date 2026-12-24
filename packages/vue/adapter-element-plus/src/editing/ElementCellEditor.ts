import {
  CELL_EDITOR_PROPS,
  cellEditorFields,
  type EditableCellEditorProps,
  FULLSCREEN_MODEL,
  useCellEditorHost,
  useFeatureState,
  withProps,
} from "@adapttable/vue/adapter";
import { createVNode, defineComponent, h } from "vue";

import ElementCheckbox from "../controls/ElementCheckbox.vue";
import ElementMultiSelect from "../controls/ElementMultiSelect.vue";
import ElementSelect from "../controls/ElementSelect.vue";
import { focusControlRef } from "../controls/focusRef";
import { elementValueField } from "../controls/valueField";

/** The kit owns its nested popup; draft and commit transitions stay in Chrome. */
const ElementCellEditorPresentation = defineComponent(
  (props: EditableCellEditorProps<unknown> & { className?: string }) => {
    const fullscreen = useFeatureState(FULLSCREEN_MODEL);
    const { present, popup, fieldRef, hostAttrs } = useCellEditorHost(props);
    function control() {
      const editor = props.controller.editor;
      const fields = cellEditorFields(
        props,
        fieldRef(),
        focusControlRef(props.editorRef),
        popup
      );
      if (editor === "boolean") return h(ElementCheckbox, fields.checkbox());
      // A list or a calendar mounts outside the scroll box, so a short table or
      // a pinned cell does not clip or cover it, and it counts as the editor's
      // own popup.
      const layer = {
        teleported: true,
        appendTo: fullscreen.value?.container ?? undefined,
      };
      if (editor && typeof editor === "object")
        return editor.type === "multi-select"
          ? h(ElementMultiSelect, { ...fields.multiSelect(), ...layer })
          : h(ElementSelect, { ...fields.select(), ...layer });
      return elementValueField(fields.input(), {
        ...layer,
        onOpenChange: (open) => {
          popup.value = open;
        },
      });
    }
    return () =>
      h(
        "div",
        {
          ...hostAttrs,
          class: "adapttable-element-plus-editor-host",
        },
        present.value ? [control()] : []
      );
  },
  {
    name: "ElementCellEditor",
    inheritAttrs: false,
    props: CELL_EDITOR_PROPS,
  }
);

// Keep the row type at the functional boundary; the presentation validates
// values and owns the editor's reactive lifecycle.
const ElementCellEditor = /* @__PURE__ */ withProps(
  function ElementCellEditor<TRow>(
    props: EditableCellEditorProps<TRow> & { className?: string }
  ) {
    return createVNode(ElementCellEditorPresentation, { ...props });
  },
  CELL_EDITOR_PROPS,
  { inheritAttrs: false }
);
export default ElementCellEditor;

import {
  CELL_EDITOR_PROPS,
  cellEditorFields,
  type EditableCellEditorProps,
  useCellEditorHost,
  withProps,
} from "@adapttable/vue/adapter";
import { createVNode, defineComponent, h } from "vue";

import BvnCheckbox from "../controls/BvnCheckbox.vue";
import BvnInput from "../controls/BvnInput.vue";
import BvnMultiSelect from "../controls/BvnMultiSelect.vue";
import BvnSelect from "../controls/BvnSelect.vue";
import { focusControlRef } from "../controls/focusRef";

/** The kit owns its nested popup; draft and commit transitions stay in Chrome. */
const BvnCellEditorPresentation = defineComponent(
  (props: EditableCellEditorProps<unknown> & { className?: string }) => {
    const { present, popup, fieldRef, hostAttrs } = useCellEditorHost(props);
    function control() {
      const editor = props.controller.editor;
      const fields = cellEditorFields(
        props,
        fieldRef(),
        focusControlRef(props.editorRef),
        popup
      );
      if (editor === "boolean") return h(BvnCheckbox, fields.checkbox());
      if (editor && typeof editor === "object")
        return editor.type === "multi-select"
          ? h(BvnMultiSelect, fields.multiSelect())
          : h(BvnSelect, fields.select());
      return h(BvnInput, fields.input());
    }
    return () =>
      h(
        "div",
        {
          ...hostAttrs,
          class: "adapttable-bootstrap-vue-next-editor-host",
        },
        present.value ? [control()] : []
      );
  },
  {
    name: "BvnCellEditor",
    inheritAttrs: false,
    props: CELL_EDITOR_PROPS,
  }
);

// Keep the row type at the functional boundary; the presentation validates
// values and owns the editor's reactive lifecycle.
const BvnCellEditor = /* @__PURE__ */ withProps(
  function BvnCellEditor<TRow>(
    props: EditableCellEditorProps<TRow> & { className?: string }
  ) {
    return createVNode(BvnCellEditorPresentation, { ...props });
  },
  CELL_EDITOR_PROPS,
  { inheritAttrs: false }
);
export default BvnCellEditor;

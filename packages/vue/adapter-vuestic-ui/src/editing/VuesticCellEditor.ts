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

import { focusControlRef } from "../controls/focusRef";
import { vuesticValueField } from "../controls/valueField";
import VuesticCheckbox from "../controls/VuesticCheckbox.vue";
import VuesticMultiSelect from "../controls/VuesticMultiSelect.vue";
import VuesticSelect from "../controls/VuesticSelect.vue";

/** The focused field: a native input or text area, or a select's combobox. */
function isField(target: EventTarget | null): target is HTMLElement {
  return (
    target instanceof HTMLElement &&
    target.matches('input, textarea, [role="combobox"]')
  );
}

/** The kit owns its nested popup; draft and commit transitions stay in Chrome. */
const VuesticCellEditorPresentation = defineComponent(
  (props: EditableCellEditorProps<unknown> & { className?: string }) => {
    const fullscreen = useFeatureState(FULLSCREEN_MODEL);
    const { present, popup, fieldRef, hostAttrs } = useCellEditorHost(
      props,
      isField
    );
    function control() {
      const editor = props.controller.editor;
      const fields = cellEditorFields(
        props,
        fieldRef(),
        focusControlRef(props.editorRef),
        popup
      );
      if (editor === "boolean") return h(VuesticCheckbox, fields.checkbox());
      // A list or a calendar mounts outside the scroll box, so a short table or
      // a pinned cell does not clip or cover it, and it counts as the editor's
      // own popup.
      const layer = {
        teleported: true,
        appendTo: fullscreen.value?.container ?? undefined,
      };
      if (editor && typeof editor === "object")
        return editor.type === "multi-select"
          ? h(VuesticMultiSelect, { ...fields.multiSelect(), ...layer })
          : h(VuesticSelect, { ...fields.select(), ...layer });
      return vuesticValueField(fields.input(), {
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
          class: "adapttable-vuestic-ui-editor-host",
        },
        present.value ? [control()] : []
      );
  },
  {
    name: "VuesticCellEditor",
    inheritAttrs: false,
    props: CELL_EDITOR_PROPS,
  }
);

// Keep the row type at the functional boundary; the presentation validates
// values and owns the editor's reactive lifecycle.
const VuesticCellEditor = /* @__PURE__ */ withProps(
  function VuesticCellEditor<TRow>(
    props: EditableCellEditorProps<TRow> & { className?: string }
  ) {
    return createVNode(VuesticCellEditorPresentation, { ...props });
  },
  CELL_EDITOR_PROPS,
  { inheritAttrs: false }
);
export default VuesticCellEditor;

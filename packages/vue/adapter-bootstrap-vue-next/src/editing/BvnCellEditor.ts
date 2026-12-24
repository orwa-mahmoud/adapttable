import {
  type EditableCellEditorProps,
  editorInputType,
  formatMultiDraft,
  readMultiDraft,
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
const editorRuntimeProps: (keyof (EditableCellEditorProps<unknown> & {
  className?: string;
}))[] = [
  "controller",
  "label",
  "attrs",
  "editorRef",
  "onChange",
  "onBlur",
  "onKeyDown",
  "className",
];

const BvnCellEditorPresentation = defineComponent(
  (props: EditableCellEditorProps<unknown> & { className?: string }) => {
    const { present, popup, fieldRef, hostAttrs } = useCellEditorHost(props);
    function control() {
      const editor = props.controller.editor;
      const inputRef = fieldRef();
      const attrs = {
        ...props.attrs,
        class: props.className,
        "aria-label": props.label,
      };
      if (editor === "boolean")
        return h(BvnCheckbox, {
          ...attrs,
          label: props.label,
          checked: props.controller.draft === "true",
          inputRef,
          onChange: (checked) => props.onChange(String(checked)),
        });
      if (editor && typeof editor === "object") {
        const select = {
          ...attrs,
          ref: focusControlRef(props.editorRef),
          options: props.controller.selectOptions,
          onVisibleChange: (open: boolean) => {
            popup.value = open;
          },
        };
        if (editor.type === "multi-select")
          return h(BvnMultiSelect, {
            ...select,
            value: readMultiDraft(props.controller.draft),
            onChange: (values) => props.onChange(formatMultiDraft(values)),
          });
        return h(BvnSelect, {
          ...select,
          value: props.controller.draft,
          onChange: props.onChange,
        });
      }
      return h(BvnInput, {
        ...attrs,
        type: editorInputType(editor),
        value: props.controller.draft,
        inputRef,
        onChange: props.onChange,
      });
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
    props: editorRuntimeProps,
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
  editorRuntimeProps,
  { inheritAttrs: false }
);
export default BvnCellEditor;

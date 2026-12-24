import {
  type EditableCellEditorProps,
  editorInputType,
  formatMultiDraft,
  FULLSCREEN_MODEL,
  readMultiDraft,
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

const ElementCellEditorPresentation = defineComponent(
  (props: EditableCellEditorProps<unknown> & { className?: string }) => {
    const fullscreen = useFeatureState(FULLSCREEN_MODEL);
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
        return h(ElementCheckbox, {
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
          return h(ElementMultiSelect, {
            ...select,
            value: readMultiDraft(props.controller.draft),
            onChange: (values) => props.onChange(formatMultiDraft(values)),
          });
        return h(ElementSelect, {
          ...select,
          value: props.controller.draft,
          onChange: props.onChange,
        });
      }
      // The calendar mounts outside the scroll box, so a short table or a
      // pinned cell does not clip it, and it counts as the editor's own popup.
      return elementValueField(
        {
          ...attrs,
          type: editorInputType(editor),
          value: props.controller.draft,
          inputRef,
          onChange: props.onChange,
        },
        {
          teleported: true,
          appendTo: fullscreen.value?.container ?? undefined,
          onOpenChange: (open) => {
            popup.value = open;
          },
        }
      );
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
    props: editorRuntimeProps,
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
  editorRuntimeProps,
  { inheritAttrs: false }
);
export default ElementCellEditor;

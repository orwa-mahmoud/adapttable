/** What a kit's cell editor hands its own controls. */
import {
  editorInputType,
  formatMultiDraft,
  readMultiDraft,
} from "@adapttable/core/editing";
import type { Ref } from "vue";

import type { FieldRef } from "./cellEditorHost";
import type { EditableCellEditorProps } from "./editableCellChrome";

/** The runtime props of a kit's cell editor. @public */
export const CELL_EDITOR_PROPS: (
  keyof EditableCellEditorProps<unknown> | "className"
)[] = [
  "controller",
  "label",
  "attrs",
  "editorRef",
  "onChange",
  "onBlur",
  "onKeyDown",
  "className",
];

/**
 * The props a kit's checkbox, selects and value field take from the cell they
 * edit.
 *
 * @param props - What the binding hands the editor.
 * @param inputRef - The ref of the element that is typed in.
 * @param selectRef - The ref of a select, which can only be focused.
 * @param popup - Whether the editor's own popup is open.
 *
 * @public
 */
export function cellEditorFields<TSelectRef>(
  props: EditableCellEditorProps<unknown> & { className?: string },
  inputRef: FieldRef,
  selectRef: TSelectRef,
  popup: Ref<boolean>
) {
  const { controller } = props;
  const attrs = {
    ...props.attrs,
    class: props.className,
    "aria-label": props.label,
  };
  const select = {
    ...attrs,
    ref: selectRef,
    options: controller.selectOptions,
    onVisibleChange: (open: boolean) => {
      popup.value = open;
    },
  };
  return {
    checkbox: () => ({
      ...attrs,
      label: props.label,
      checked: controller.draft === "true",
      inputRef,
      onChange: (checked: boolean) => props.onChange(String(checked)),
    }),
    select: () => ({
      ...select,
      value: controller.draft,
      onChange: props.onChange,
    }),
    multiSelect: () => ({
      ...select,
      value: readMultiDraft(controller.draft),
      onChange: (values: readonly string[]) =>
        props.onChange(formatMultiDraft(values)),
    }),
    input: () => ({
      ...attrs,
      type: editorInputType(controller.editor),
      value: controller.draft,
      inputRef,
      onChange: props.onChange,
    }),
  };
}

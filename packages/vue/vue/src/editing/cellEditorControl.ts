/** Which of a kit's controls edits a cell, and what that control is given. */
import { editorInputType } from "@adapttable/core/editing";
import type { VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import type { EditableCellEditorProps } from "./editableCellChrome";

/** The controls a kit edits a cell with. @public */
export interface CellEditorKit {
  readonly input: (control: {
    readonly attrs: Attrs;
    readonly type: string;
    readonly value: string;
    readonly onChange: (value: string) => void;
  }) => VNodeChild;
  readonly checkbox: (control: {
    readonly attrs: Attrs;
    readonly checked: boolean;
    readonly onChange: (checked: boolean) => void;
  }) => VNodeChild;
  readonly select: (control: {
    readonly attrs: Attrs;
    readonly value: string;
    readonly options: readonly {
      readonly value: string;
      readonly label: string;
    }[];
    readonly onChange: (value: string) => void;
    readonly onOpenChange: (open: boolean) => void;
  }) => VNodeChild;
  /** The list of a cell that holds several choices. */
  readonly multiSelect: () => VNodeChild;
}

/**
 * Draws a cell's editor with a kit's own controls.
 *
 * @param control - What the binding hands the editor.
 * @param className - The host's class for it.
 * @param choice - The popup of the kit's select, which holds the edit open.
 * @param kit - The kit's controls.
 * @returns The editor.
 *
 * @public
 */
export function cellEditorControl<TRow>(
  control: EditableCellEditorProps<TRow>,
  className: string | undefined,
  choice: {
    readonly onChoiceBlur: () => void;
    readonly onOpenChange: (open: boolean) => void;
  },
  kit: CellEditorKit
): VNodeChild {
  const { editor, draft, selectOptions } = control.controller;
  const attrs = {
    ...control.attrs,
    ref: control.editorRef,
    class: className,
    onKeydown: control.onKeyDown,
    onBlur: control.onBlur,
  };
  if (editor && typeof editor === "object") {
    if (editor.type === "multi-select") return kit.multiSelect();
    return kit.select({
      attrs: { ...attrs, onBlur: choice.onChoiceBlur },
      value: draft,
      options: selectOptions,
      onChange: control.onChange,
      onOpenChange: choice.onOpenChange,
    });
  }
  if (editor === "boolean")
    return kit.checkbox({
      attrs,
      checked: draft === "true",
      onChange: (checked) => control.onChange(String(checked)),
    });
  return kit.input({
    attrs,
    type: editorInputType(editor),
    value: draft,
    onChange: control.onChange,
  });
}

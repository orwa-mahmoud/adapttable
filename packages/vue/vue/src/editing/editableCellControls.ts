/** An editable cell's controls, around a kit's own button and editor. */
import { Fragment, h, type VNodeChild } from "vue";

import type { Attrs } from "../attrs";
import type { DataTableClassNames } from "../tableAdapterContracts";
import type {
  EditableCellChromeSlots,
  EditableCellEditorProps,
  EditableCellModel,
} from "./editableCellChrome";
import { editableCustomControl } from "./editableCellChrome";

/** What a kit draws an editable cell with. @public */
export interface EditableCellKit<TRow> {
  readonly button: (attrs: Attrs, content: VNodeChild) => VNodeChild;
  /** The kit's class for the button that holds the cell's value. */
  readonly valueClass: string;
  /** What makes that button read as plain text in the kit. */
  readonly valueAttrs?: Attrs;
  /** Draws the kit's editor; a column's own editor is drawn without it. */
  readonly editor: (props: EditableCellEditorProps<TRow>) => VNodeChild;
}

/**
 * The slots of `EditableCellChrome` in the markup the kits share.
 *
 * @param names - The table's class names.
 * @param model - The cell's model, for a column's own editor.
 * @param kit - The kit's own button and editor.
 * @returns The cell's slots.
 *
 * @public
 */
export function editableCellControls<TRow>(
  names: () => DataTableClassNames,
  model: () => EditableCellModel<TRow>,
  kit: EditableCellKit<TRow>
): EditableCellChromeSlots<TRow> {
  return {
    Activate: (control) =>
      kit.button(
        {
          ...kit.valueAttrs,
          title: control.title,
          "aria-description": control.title,
          class: [kit.valueClass, control.className, names().editCellActivate],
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
      return editor && typeof editor === "object" && editor.type === "custom"
        ? h(Fragment, [
            editor.render(editableCustomControl(model())) as VNodeChild,
          ])
        : kit.editor(control);
    },
    Button: (control) =>
      kit.button(
        {
          class: [
            control.className,
            control.part === "edit-cell-rollback"
              ? names().editCellRollback
              : names().editCellConflictButton,
          ],
          "data-adapttable-part": control.part,
          onMousedown: control.onMouseDown,
          onClick: control.onClick,
        },
        control.label
      ),
  };
}

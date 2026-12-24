/** A cell editor whose choices are a popup or a list, apart from the kit. */
import { formatMultiDraft } from "@adapttable/core/editing";
import { shallowRef } from "vue";

import type { EditableCellEditorProps } from "./editableCellChrome";

/** When a choice editor commits, and what its list hands on. @public */
export interface ChoiceEditor {
  /** Told when the select's popup opens and closes. */
  readonly onOpenChange: (open: boolean) => void;
  /** Leaves the edit, unless the focus went into the open popup. */
  readonly onChoiceBlur: () => void;
  /** Leaves the edit once focus is outside the list. */
  readonly onListBlur: (event: FocusEvent) => void;
  /** Hands on the values chosen in the list. */
  readonly onListChange: (value: unknown) => void;
}

/**
 * Keeps a cell in edit mode while its select's popup or its list has focus.
 *
 * @param control - Reads what the binding hands the editor.
 *
 * @public
 */
export function useChoiceEditor(
  control: () => Pick<EditableCellEditorProps<never>, "onBlur" | "onChange">
): ChoiceEditor {
  const open = shallowRef(false);
  return {
    onOpenChange: (next) => {
      open.value = next;
    },
    onChoiceBlur: () => {
      if (!open.value) control().onBlur();
    },
    onListBlur: (event) => {
      if (
        !(event.relatedTarget instanceof Node) ||
        !(event.currentTarget instanceof HTMLElement) ||
        !event.currentTarget.contains(event.relatedTarget)
      )
        control().onBlur();
    },
    onListChange: (value) => {
      if (!Array.isArray(value)) return;
      control().onChange(
        formatMultiDraft(
          value.filter((item): item is string => typeof item === "string")
        )
      );
    },
  };
}

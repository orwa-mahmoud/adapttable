/**
 * The keyboard while rows change their order. Vue moves a row by taking its
 * element out and putting it back in, which takes the focus off it. A row that
 * leaves the data takes the focus with it.
 */
import { focusedElement, holdFocusThroughMove } from "@adapttable/core/binding";
import { type ShallowRef, watch } from "vue";

import { BODY_ENTRY, rememberHeldRow } from "./holdFocus";

/**
 * Keep the focus on a control of a row as the row moves, and by it once the
 * row is gone.
 *
 * @param rows - What the table draws; a new value is a new order.
 * @param root - The table's element.
 */
export function useKeptMovedFocus(
  rows: () => unknown,
  root: Readonly<ShallowRef<HTMLElement | null>>
): void {
  let release: (() => void) | undefined;
  const end = (): void => {
    release?.();
    release = undefined;
  };
  watch(rows, () => {
    end();
    const table = root.value;
    if (!table) return;
    const goOn = rememberHeldRow(table);
    const held = focusedElement(table.ownerDocument);
    const restore =
      held instanceof HTMLElement &&
      table.contains(held) &&
      held.closest(BODY_ENTRY)
        ? holdFocusThroughMove(held, table)
        : undefined;
    release = () => {
      restore?.();
      goOn();
    };
  });
  watch(rows, end, { flush: "post" });
}

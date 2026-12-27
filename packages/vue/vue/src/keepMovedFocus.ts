/**
 * The keyboard while rows change their order. Vue moves a row by taking its
 * element out and putting it back in, which takes the focus off it.
 */
import { focusedElement, holdFocusThroughMove } from "@adapttable/core/binding";
import { type ShallowRef, watch } from "vue";

/**
 * Keep the focus on a control of a row as the row moves.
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
    const held = table && focusedElement(table.ownerDocument);
    if (
      table &&
      held instanceof HTMLElement &&
      table.contains(held) &&
      held.closest("[data-row-id]")
    )
      release = holdFocusThroughMove(held, table);
  });
  watch(rows, end, { flush: "post" });
}

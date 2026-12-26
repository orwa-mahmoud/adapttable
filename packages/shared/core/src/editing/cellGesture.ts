import { fromInteractiveChild } from "../rows/rowClickProps";
import type { EditActivation } from "./editableCell";

/**
 * Open a cell's editor from anywhere in the cell. The edit button is as tall
 * as its own text, so in a row a neighbour makes taller the space around it
 * belongs to the cell: this hands the gesture made there to the button. A
 * control the cell holds beside the value keeps its own clicks.
 *
 * @param element - The table's root, or an element around it.
 * @param activation - The gesture that opens an editor; a double-click when
 *   absent.
 * @returns Stops listening.
 *
 * @public
 */
export function openEditorFromCell(
  element: HTMLElement,
  activation?: EditActivation
): () => void {
  const type = activation === "click" ? "click" : "dblclick";
  const forward = (event: MouseEvent): void => {
    const target = event.target as Element;
    const cell = target.closest<HTMLElement>("[data-adapttable-part]");
    if (cell?.dataset.adapttablePart !== "cell") return;
    if (fromInteractiveChild(target, cell)) return;
    const button = cell.querySelector(
      '[data-adapttable-part="edit-cell-activate"]'
    );
    if (!button) return;
    event.stopPropagation();
    button.dispatchEvent(new MouseEvent(type, event));
  };
  element.addEventListener(type, forward, true);
  return () => {
    element.removeEventListener(type, forward, true);
  };
}

/**
 * The keyboard when live data takes away the row it was in. A removed element
 * drops the focus to the page, and the next Tab starts from the top.
 */
import {
  focusAfterRemoval,
  focusedElement,
  ownElements,
} from "@adapttable/core/binding";
import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";

const ROW = "[data-row-id]";
const PART = "[data-adapttable-part]";

/** A control of a row, and where the row stands among the drawn ones. */
interface HeldControl {
  readonly control: Element;
  readonly id: string | null;
  /** The part names around the control, inside its row, nearest first. */
  readonly parts: readonly string[];
  readonly at: number;
}

function heldIn(table: Element, control: Element | null): HeldControl | null {
  const row = control?.closest(ROW);
  // The place of a focused cell is the grid's own to fill.
  if (!control || !row || control.matches("td,th")) return null;
  const at = ownElements(table, ROW).indexOf(row as HTMLElement);
  if (at === -1) return null;
  const parts: string[] = [];
  for (
    let part = control.closest(PART);
    part && part !== row && row.contains(part);
    part = part.parentElement?.closest(PART) ?? null
  )
    parts.push(
      `[data-adapttable-part="${part.getAttribute("data-adapttable-part") ?? ""}"]`
    );
  return { control, id: row.getAttribute("data-row-id"), parts, at };
}

/**
 * Hand the focus to the same control of the row now in its place, once the row
 * that had it left the data.
 *
 * @param root - The table's root.
 * @param rows - The rows on the page; a new list is new data.
 */
export function useHeldRow(
  root: RefObject<HTMLElement | null>,
  rows: readonly unknown[]
): void {
  const held = useRef<HeldControl | null>(null);
  useEffect(() => {
    const table = root.current;
    if (!table) return undefined;
    const track = (): void => {
      held.current = heldIn(table, focusedElement(table.ownerDocument));
    };
    const leave = (): void => {
      // A control the reader left is no longer theirs; one that was removed is.
      queueMicrotask(() => {
        const was = held.current?.control;
        if (was?.isConnected && focusedElement(table.ownerDocument) !== was)
          held.current = null;
      });
    };
    table.addEventListener("focusin", track);
    table.addEventListener("focusout", leave);
    return () => {
      table.removeEventListener("focusin", track);
      table.removeEventListener("focusout", leave);
    };
  }, [root]);
  useLayoutEffect(() => {
    const was = held.current;
    const table = root.current;
    if (!was || !table) return;
    if (was.control.isConnected) {
      held.current = heldIn(table, was.control);
      return;
    }
    held.current = null;
    const now = focusedElement(table.ownerDocument);
    if (now && now !== table.ownerDocument.body) return;
    const drawn = ownElements(table, ROW);
    // Pinned, or drawn elsewhere: the row is not gone, and whoever moved it
    // follows it.
    if (drawn.some((row) => row.getAttribute("data-row-id") === was.id)) return;
    focusAfterRemoval({
      root: drawn[was.at] ?? drawn[was.at - 1] ?? table,
      control: was.parts[0] ?? "button",
      index: 0,
      otherwise: [...was.parts.slice(1), "button,input,[tabindex]"],
    });
  }, [root, rows]);
}

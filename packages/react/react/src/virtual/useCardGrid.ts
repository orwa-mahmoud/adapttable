/**
 * How many cards a line of the card list holds, kept current.
 *
 * Only a windowed card list asks: the browser lays the cards out from CSS,
 * and the number is needed to count lines. Import it from the window code
 * only, so a table that never windows carries no observer.
 */

import {
  type CardGrid,
  observeCardGrid,
  ONE_CARD_PER_LINE,
  sameCardGrid,
} from "@adapttable/core/binding";
import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

const CARD_LIST = '[data-adapttable-part="cards"]';

/**
 * The card list's grid: cards on a line and the space between lines.
 *
 * The list is read as soon as it is in the page, before the browser paints,
 * and again whenever it changes size. Until then, and while `enabled` is
 * false, it is one card on a line.
 *
 * @param enabled - Whether a card list is windowed now.
 * @param root - An element the card list is drawn inside: the table's root.
 */
export function useCardGrid(
  enabled: boolean,
  root: RefObject<Element | null> | undefined
): CardGrid {
  const [grid, setGrid] = useState<CardGrid>(ONE_CARD_PER_LINE);
  const listRef = useRef<Element | null>(null);
  const stopRef = useRef<(() => void) | undefined>(undefined);

  // After every commit: the list arrives with the first cards, and is another
  // element once the table has switched to rows and back.
  useLayoutEffect(() => {
    const list = enabled
      ? (root?.current?.querySelector(CARD_LIST) ?? null)
      : null;
    if (list === listRef.current) return;
    listRef.current = list;
    stopRef.current?.();
    const report = (next: CardGrid): void => {
      setGrid((previous) => (sameCardGrid(previous, next) ? previous : next));
    };
    if (list === null) {
      stopRef.current = undefined;
      report(ONE_CARD_PER_LINE);
      return;
    }
    stopRef.current = observeCardGrid(list, report);
  });

  useEffect(
    () => () => {
      stopRef.current?.();
      stopRef.current = undefined;
      listRef.current = null;
    },
    []
  );

  return grid;
}

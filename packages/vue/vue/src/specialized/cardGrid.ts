/**
 * How many cards a line of the card list holds, kept current.
 *
 * Only a windowed card list asks: the browser lays the cards out from CSS,
 * and the number is needed to count lines. Its own module beside the window,
 * so a table that never windows carries no observer.
 */
import {
  type CardGrid,
  observeCardGrid,
  ONE_CARD_PER_LINE,
  sameCardGrid,
} from "@adapttable/core/window";
import { type ShallowRef, shallowRef, watch } from "vue";

const CARD_LIST = '[data-adapttable-part="cards"]';

/** What {@link useCardGrid} reads. */
export interface CardGridInput {
  /** Whether a card list is windowed now. */
  readonly enabled: () => boolean;
  /** An element the card list is drawn inside: the table's scroll box. */
  readonly root: () => Element | null;
  /**
   * What the list's arrival follows: read in the watcher so the list is
   * looked for again once it can be in the page.
   */
  readonly drawn: () => unknown;
}

/**
 * The card list's grid: cards on a line and the space between lines. The list
 * is read once it is in the page and again whenever it changes size; until
 * then, and while `enabled` is false, it is one card on a line. Call it in a
 * component or an effect scope; stopping the scope releases the observer.
 *
 * @param input - See {@link CardGridInput}.
 */
export function useCardGrid(
  input: CardGridInput
): Readonly<ShallowRef<CardGrid>> {
  const grid = shallowRef<CardGrid>(ONE_CARD_PER_LINE);
  const report = (next: CardGrid): void => {
    if (!sameCardGrid(grid.value, next)) grid.value = next;
  };
  watch(
    () => [input.enabled(), input.root(), input.drawn()] as const,
    ([enabled, root], _previous, cleanup) => {
      const list = enabled ? (root?.querySelector(CARD_LIST) ?? null) : null;
      if (list === null) {
        report(ONE_CARD_PER_LINE);
        return;
      }
      cleanup(observeCardGrid(list, report));
    },
    { immediate: true, flush: "post" }
  );
  return grid;
}

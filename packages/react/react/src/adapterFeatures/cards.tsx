import { coreCards } from "@adapttable/core/binding";
import type { ReactNode } from "react";

import { slotRender } from "../features/providers";
import type { StaticTableFeature } from "../features/tableFeature";
import {
  CARDS_BODY,
  type CardsBodyDraw,
  type CardsBodyProps,
  SORT_CHOICE,
  type SortChoiceProps,
} from "../kit/cardsRegion";

/**
 * Kit renderers for the phone cards.
 *
 * @public
 */
export interface AdapterCardsComponents {
  /** The card list, drawn from the finished view. */
  readonly Cards: <TRow>(props: CardsBodyProps<TRow>) => ReactNode;
  /** The sort choice, from `createSortChoice`. */
  readonly SortChoice: (props: Readonly<SortChoiceProps>) => ReactNode;
}

/**
 * Rows as cards on a phone, drawn with a kit's own card list. The table draws
 * cards only while this feature is composed.
 *
 * @param components - The kit's card list and sort choice.
 * @returns The kit's `cards`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterCardsFeature({
  Cards,
  SortChoice,
}: AdapterCardsComponents): () => StaticTableFeature {
  const renders = [
    slotRender<CardsBodyDraw>(CARDS_BODY, (props) => <Cards {...props} />),
    slotRender(SORT_CHOICE, (props) => <SortChoice {...props} />),
  ];
  return () => ({ ...coreCards(), renders });
}

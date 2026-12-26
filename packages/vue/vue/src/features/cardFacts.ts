/**
 * What a table's own model says of its cards: their attributes, and the sort
 * choice that stands in for the headers a card list lacks.
 *
 * A module of its own: a headless table reads these and draws no cards.
 */
import type { TableSource } from "@adapttable/core";
import {
  cardPositionAttributes,
  cardSetSize,
  deriveSortByOptions,
  toolbarSortOptions,
} from "@adapttable/core/binding";

/** What a card's attributes are made from. */
export interface CardAttributesInput {
  /** The row's id. */
  readonly id: string;
  /** Where the row sits among the loaded rows. */
  readonly index: number;
  /** Where the loaded rows start in the dataset. */
  readonly windowStart: number;
  /** The table's source. */
  readonly source: TableSource<unknown>;
  /** The row's click attributes, when a click does something. */
  readonly click: object | undefined;
  /** Whether the row is selected. */
  readonly selected: boolean | undefined;
}

/** A card's own attributes: its row, its state and its place in the list. */
export function cardAttributes(
  input: CardAttributesInput
): Record<string, unknown> {
  const { id, index, windowStart, source, click, selected } = input;
  const size = cardSetSize(source, windowStart);
  return {
    ...click,
    "data-clickable": click ? "" : undefined,
    "data-adapttable-part": "card",
    "data-row-id": id,
    "data-index": index,
    "data-selected": selected ? "" : undefined,
    "data-stagger": "",
    ...cardPositionAttributes(
      size,
      windowStart + index,
      size > source.rows.length
    ),
  };
}

/** What a table's own model says of its cards: all a headless table reads. */
export const CARD_FACTS = {
  attributes: cardAttributes,
  deriveSortOptions: deriveSortByOptions,
  toolbarSortOptions,
} as const;

/** See {@link CARD_FACTS}. */
export type CardFacts = typeof CARD_FACTS;

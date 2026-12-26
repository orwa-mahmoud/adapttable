/**
 * What the phone cards bring to a table: what its model says of them, their
 * models and their window.
 *
 * `cards()` carries {@link CARD_PARTS} in its patch. A table that composes no
 * cards never reaches them.
 */
import {
  deriveSortByOptions,
  toolbarSortOptions,
} from "@adapttable/core/binding";

import { useMobileCardsModel } from "../layout/cardModels";
import { windowedCards } from "../specialized/bodyWindowSlots";
import { cardAttributes } from "./cardFacts";

/** The code a table draws its phone cards with. */
export const CARD_PARTS = {
  attributes: cardAttributes,
  deriveSortOptions: deriveSortByOptions,
  toolbarSortOptions,
  model: useMobileCardsModel,
  window: windowedCards,
} as const;

/** See {@link CARD_PARTS}. */
export type CardParts = typeof CARD_PARTS;

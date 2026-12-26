/** Phone cards: the rows as a list of cards, and the sort choice beside it. */
import { coreCards, singleSort, slotRender } from "@adapttable/core/binding";
import { h, type VNodeChild } from "vue";

import { MobileCardsChrome } from "../layout/cardsChrome";
import {
  CARDS_BODY,
  type CardsBodyDraw,
  type CardsBodyProps,
  SORT_CHOICE,
  type SortChoiceProps,
} from "../layout/cardsSlots";
import type { TableParts } from "../shell/tableParts";
import { CARD_PARTS } from "./cardParts";
import type { StaticTableFeature } from "./tableFeature";

/** The choice and its label on one line, wide enough to read. */
const SORT_FIELD = {
  display: "flex",
  flex: "1 1 10rem",
  alignItems: "center",
  gap: "0.5rem",
  // A library's select may be wide at rest: it shrinks before the page grows.
  minWidth: 0,
};
const SORT_SELECT = { flex: "1 1 6rem", minWidth: "6rem" };

function sortChoice(props: SortChoiceProps): VNodeChild {
  const { controls, classNames: names, labels, options } = props;
  const { sortLevels, setSortLevels } = props;
  // A sort by several columns is no single choice.
  const sorted = singleSort(sortLevels);
  const descending = sorted?.dir === "desc";
  return [
    h("div", { style: SORT_FIELD }, [
      h("span", labels.sortBy),
      controls.Select({
        attrs: {
          style: SORT_SELECT,
          "aria-label": labels.sortBy,
          "data-adapttable-part": "sort-select",
          class: names.sortSelect,
        },
        label: labels.sortBy,
        value: sorted?.key ?? "",
        options: [{ value: "", label: "—" }, ...options],
        onChange: (key) =>
          setSortLevels(key ? [{ key, dir: sorted?.dir ?? "asc" }] : []),
      }),
    ]),
    controls.Button({
      attrs: {
        type: "button",
        disabled: !sorted,
        "data-adapttable-part": "sort-direction",
        class: names.sortDirectionButton,
        onClick: () => {
          if (sorted)
            setSortLevels([
              { key: sorted.key, dir: descending ? "asc" : "desc" },
            ]);
        },
      },
      content: descending ? labels.sortAscending : labels.sortDescending,
    }),
  ];
}

/** The binding's card list, each row in a plain `article`. */
function plainCards<TRow>(props: CardsBodyProps<TRow>): VNodeChild {
  return h(MobileCardsChrome<TRow>, props);
}

/**
 * Rows as cards on a phone, drawn with a kit's own card list. The table draws
 * cards only while this feature is composed.
 *
 * @param draw - Draws the kit's card list. Without it each row is a plain
 *   `article`.
 * @returns The kit's `cards`.
 *
 * @public
 */
/* @__NO_SIDE_EFFECTS__ */
export function createAdapterCardsFeature(
  draw: CardsBodyDraw = plainCards
): () => StaticTableFeature {
  return () => ({
    ...coreCards(),
    apply: () => ({ cardParts: CARD_PARTS }) satisfies TableParts,
    renders: [
      slotRender(CARDS_BODY, draw),
      slotRender(SORT_CHOICE, sortChoice),
    ],
  });
}

/**
 * Draw the rows as cards on a phone, with the sort choice in the toolbar.
 * Without it the table scrolls sideways there.
 *
 * @public
 */
export const cards: () => StaticTableFeature =
  /* @__PURE__ */ createAdapterCardsFeature();

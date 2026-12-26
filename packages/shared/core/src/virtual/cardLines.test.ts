/**
 * A card list windowed by lines.
 *
 * The window counts lines; everything around it counts cards. These pin the
 * split into lines and the way back, because a wrong line shows as a blank
 * gap or a jumping scroll, and a wrong count stalls the next page.
 */
import { describe, expect, it, vi } from "vitest";

import { CARD_LINE_ATTRIBUTE } from "../layout/cardGrid";
import {
  type CardLine,
  cardLineEstimate,
  type CardLineItem,
  cardLineItems,
  cardLineMark,
  cardLineMeasure,
  cardLineOf,
  cardLineOverscan,
  cardLineWindow,
  cardRowWindow,
  lastCardLineItem,
  planCardLines,
} from "./cardLines";

const cards = (count: number): CardLineItem[] =>
  Array.from({ length: count }, (_, index) => ({ key: `r${String(index)}` }));

const spans = (lines: readonly CardLine[]): number[][] =>
  lines.map(({ start, end }) => [start, end]);

/** A card element that says which item it is. */
function card(index: number): HTMLElement {
  const element = document.createElement("li");
  element.dataset.index = String(index);
  return element;
}

describe("planCardLines", () => {
  it("fills each line and leaves the last one short", () => {
    expect(spans(planCardLines(cards(7), 3))).toEqual([
      [0, 3],
      [3, 6],
      [6, 7],
    ]);
  });

  it("gives a group heading its own line and starts its cards on the next", () => {
    const items: CardLineItem[] = [
      { key: "g1", full: true },
      { key: "a" },
      { key: "b" },
      { key: "g2", full: true },
      { key: "c" },
      { key: "d" },
      { key: "e" },
      { key: "f" },
    ];
    expect(spans(planCardLines(items, 3))).toEqual([
      [0, 1],
      [1, 3],
      [3, 4],
      [4, 7],
      [7, 8],
    ]);
  });

  it("starts a new line after a separator", () => {
    expect(
      spans(
        planCardLines(
          [{ key: "a" }, { key: "b", startsLine: true }, { key: "c" }],
          3
        )
      )
    ).toEqual([
      [0, 1],
      [1, 3],
    ]);
  });

  it("keys a line by its width, and a single-card line by its card", () => {
    expect(planCardLines(cards(4), 2).map((line) => line.key)).toEqual([
      "2:r0",
      "2:r2",
    ]);
    expect(planCardLines(cards(2), 1).map((line) => line.key)).toEqual([
      "r0",
      "r1",
    ]);
  });

  it("draws one card to a line for a count below one", () => {
    expect(spans(planCardLines(cards(2), 0))).toEqual([
      [0, 1],
      [1, 2],
    ]);
  });

  it("plans no line for an empty list", () => {
    expect(planCardLines([], 3)).toEqual([]);
  });
});

describe("the way back from lines to cards", () => {
  const lines = planCardLines(cards(7), 3);

  it("goes back to every row once and in order", () => {
    expect(cardLineItems(lines, [1, 2])).toEqual([3, 4, 5, 6]);
    expect(cardLineItems(lines, [0, 1, 2])).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(cardLineItems(lines, [9])).toEqual([]);
  });

  it("finds the line an item is on", () => {
    expect(cards(7).map((_, index) => cardLineOf(lines, index))).toEqual([
      0, 0, 0, 1, 1, 1, 2,
    ]);
    expect(cardLineOf(lines, 7)).toBe(-1);
    expect(cardLineOf(lines, -1)).toBe(-1);
    expect(cardLineOf([], 0)).toBe(-1);
  });

  it("turns a window over lines into a window over their cards", () => {
    const measureElement = vi.fn();
    expect(
      cardLineWindow(lines, {
        enabled: true,
        indices: [1],
        paddingTop: 144,
        paddingBottom: 132,
        measureElement,
      })
    ).toEqual({
      enabled: true,
      indices: [3, 4, 5],
      paddingTop: 144,
      paddingBottom: 132,
      measureElement,
    });
  });

  it("draws every card when the window is off", () => {
    expect(
      cardLineWindow(lines, {
        enabled: false,
        indices: [0, 1, 2],
        paddingTop: 0,
        paddingBottom: 0,
      }).indices
    ).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("names the last card in view, so a short last line still counts", () => {
    // Five rows at three a line and six rows at three a line are both two
    // lines; the last item is what tells them apart.
    expect(lastCardLineItem(planCardLines(cards(5), 3), 1)).toBe(4);
    expect(lastCardLineItem(planCardLines(cards(6), 3), 1)).toBe(5);
    expect(lastCardLineItem(lines, undefined)).toBeUndefined();
    expect(lastCardLineItem(lines, 9)).toBeUndefined();
  });
});

describe("cardRowWindow", () => {
  it("hands a flat list the rows under the window, with their own indexes", () => {
    const rows = ["a", "b", "c", "d", "e"].map((id) => ({ id }));
    const measureElement = vi.fn();
    expect(
      cardRowWindow(rows, (row) => row.id, {
        enabled: true,
        indices: [3, 4, 9],
        paddingTop: 144,
        paddingBottom: 0,
        measureElement,
      })
    ).toEqual({
      enabled: true,
      rows: [
        { row: rows[3], index: 3, key: "d" },
        { row: rows[4], index: 4, key: "e" },
      ],
      paddingTop: 144,
      paddingBottom: 0,
      measureElement,
    });
  });
});

describe("cardLineEstimate", () => {
  it("estimates a line by its tallest card", () => {
    const height = (index: number): number => [100, 180, 120, 90][index] ?? 0;
    const estimate = cardLineEstimate(planCardLines(cards(4), 3), height);
    expect(estimate(0)).toBe(180);
    expect(estimate(1)).toBe(90);
  });

  it("falls back to the item's own estimate for a line it does not know", () => {
    expect(cardLineEstimate([], () => 132)(4)).toBe(132);
  });
});

describe("cardLineOverscan", () => {
  it("turns extra cards into extra lines, rounding up", () => {
    expect(cardLineOverscan(8, 3)).toBe(3);
    expect(cardLineOverscan(8, 1)).toBe(8);
    expect(cardLineOverscan(8, 0)).toBe(8);
    expect(cardLineOverscan(0, 3)).toBe(0);
  });
});

describe("measuring a line by its first card", () => {
  const items = cards(7);
  const lines = planCardLines(items, 3);

  it("gives the callback and the line to the card that begins one", () => {
    const measure = cardLineMeasure(vi.fn(), lines, items);
    expect(cardLineMark(measure, "r3")).toEqual({ measure, line: 1 });
    expect(cardLineMark(measure, "r6")).toEqual({ measure, line: 2 });
  });

  it("gives neither to a card inside a line", () => {
    const measure = cardLineMeasure(vi.fn(), lines, items);
    expect(cardLineMark(measure, "r4")).toEqual({
      measure: undefined,
      line: undefined,
    });
  });

  it("measures every card of a list that is not windowed by lines", () => {
    const plain = vi.fn();
    expect(cardLineMark(plain, "r4")).toEqual({
      measure: plain,
      line: undefined,
    });
    expect(cardLineMark(undefined, "r4")).toEqual({
      measure: undefined,
      line: undefined,
    });
  });

  it("measures a card that states its line as it is", () => {
    const inner = vi.fn();
    const measure = cardLineMeasure(inner, lines, items);
    const first = card(3);
    first.setAttribute(CARD_LINE_ATTRIBUTE, "1");
    measure(first);
    expect(inner).toHaveBeenCalledWith(first);
    expect(first.getAttribute(CARD_LINE_ATTRIBUTE)).toBe("1");
  });

  it("reads a card drawn without its line by the item it says it is", () => {
    const inner = vi.fn();
    const measure = cardLineMeasure(inner, lines, items);
    const first = card(3);
    const inside = card(4);
    measure(first);
    measure(inside);
    expect(first.getAttribute(CARD_LINE_ATTRIBUTE)).toBe("1");
    expect(inside.hasAttribute(CARD_LINE_ATTRIBUTE)).toBe(false);
    expect(inner).toHaveBeenCalledTimes(1);
    expect(inner).toHaveBeenCalledWith(first);
  });

  it("writes the line again when the list narrows under the same card", () => {
    const first = card(3);
    cardLineMeasure(vi.fn(), lines, items)(first);
    expect(first.getAttribute(CARD_LINE_ATTRIBUTE)).toBe("1");

    const narrow = planCardLines(items, 1);
    cardLineMeasure(vi.fn(), narrow, items)(first);
    expect(first.getAttribute(CARD_LINE_ATTRIBUTE)).toBe("3");

    // At two a line, item 3 is the second card of its line: not measured.
    const inner = vi.fn();
    cardLineMeasure(inner, planCardLines(items, 2), items)(first);
    expect(first.hasAttribute(CARD_LINE_ATTRIBUTE)).toBe(false);
    expect(inner).not.toHaveBeenCalled();
  });

  it("passes an element that left the list on, and skips one with no index", () => {
    const inner = vi.fn();
    const measure = cardLineMeasure(inner, lines, items);
    measure(null);
    expect(inner).toHaveBeenCalledWith(null);
    measure(document.createElement("li"));
    expect(inner).toHaveBeenCalledTimes(1);
  });
});

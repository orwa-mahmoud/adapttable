import { describe, expect, it } from "vitest";

import {
  lineCount,
  lineItems,
  lineOfIndex,
  measureItemsPerLine,
  moveItemFocus,
  tabStopItem,
} from "./itemNavigation";
import { itemsPerLineByWidth } from "./itemsPerLine";

const GRID = { count: 10, perLine: 3, pageItems: 6, dir: "ltr" } as const;

describe("moveItemFocus", () => {
  it("steps in reading order and moves whole lines", () => {
    expect(moveItemFocus(2, "ArrowRight", GRID)).toBe(3);
    expect(moveItemFocus(3, "ArrowLeft", GRID)).toBe(2);
    expect(moveItemFocus(1, "ArrowDown", GRID)).toBe(4);
    expect(moveItemFocus(4, "ArrowUp", GRID)).toBe(1);
    expect(moveItemFocus(5, "Home", GRID)).toBe(0);
    expect(moveItemFocus(5, "End", GRID)).toBe(9);
  });

  it("swaps left and right in right-to-left text", () => {
    const rtl = { ...GRID, dir: "rtl" } as const;
    expect(moveItemFocus(2, "ArrowLeft", rtl)).toBe(3);
    expect(moveItemFocus(2, "ArrowRight", rtl)).toBe(1);
  });

  it("stays at the ends and clamps a page move", () => {
    expect(moveItemFocus(9, "ArrowRight", GRID)).toBe(9);
    expect(moveItemFocus(0, "ArrowLeft", GRID)).toBe(0);
    expect(moveItemFocus(8, "ArrowDown", GRID)).toBe(8);
    expect(moveItemFocus(1, "ArrowUp", GRID)).toBe(1);
    expect(moveItemFocus(7, "PageDown", GRID)).toBe(9);
    expect(moveItemFocus(1, "PageDown", GRID)).toBe(7);
    expect(moveItemFocus(3, "PageUp", GRID)).toBe(0);
  });

  it("ignores other keys and an empty layout", () => {
    expect(moveItemFocus(0, "Enter", GRID)).toBeUndefined();
    expect(moveItemFocus(0, "End", { ...GRID, count: 0 })).toBeUndefined();
  });
});

describe("line arithmetic", () => {
  it("measures the items on the first line", () => {
    expect(
      measureItemsPerLine([
        { top: 10 },
        { top: 10.4 },
        { top: 10 },
        { top: 60 },
        { top: 60 },
      ])
    ).toBe(3);
    expect(measureItemsPerLine([])).toBe(1);
  });

  it("counts the items a line holds from its width", () => {
    expect(itemsPerLineByWidth(960, 304, 24)).toBe(3);
    expect(itemsPerLineByWidth(640, 308, 24)).toBe(2);
    expect(itemsPerLineByWidth(500, 500, 0)).toBe(1);
    expect(itemsPerLineByWidth(500, 0, 0)).toBe(1);
  });

  it("stops Tab at the item focused last, or at the first one drawn", () => {
    expect(tabStopItem(7, 10, 3, undefined)).toBe(7);
    expect(tabStopItem(7, 10, 3, [1, 2])).toBe(7);
    expect(tabStopItem(1, 10, 3, [2, 3])).toBe(6);
    // Rows left after the focus was set, and a window that has drawn nothing.
    expect(tabStopItem(9, 4, 3, undefined)).toBe(3);
    expect(tabStopItem(9, 0, 3, [])).toBe(0);
  });

  it("splits rows into lines", () => {
    const rows = Array.from({ length: 10 }, (_, index) => `r${String(index)}`);
    expect(lineCount(10, 4)).toBe(3);
    expect(lineOfIndex(9, 4)).toBe(2);
    expect(lineItems(rows, 2, 4)).toEqual([
      { row: "r8", index: 8 },
      { row: "r9", index: 9 },
    ]);
    expect(lineItems(rows, 0, 4).map((item) => item.index)).toEqual([
      0, 1, 2, 3,
    ]);
  });
});

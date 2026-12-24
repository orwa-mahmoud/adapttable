import { afterEach, describe, expect, it, vi } from "vitest";

import {
  measuredItemsPerLine,
  pageItemsOf,
  VIEW_ITEM_SELECTOR,
} from "./customLayout";

const rect = (box: Partial<DOMRect>) => () => box as DOMRect;

/** An item at a place, as a browser would lay it out. */
function item(box: Partial<DOMRect>): HTMLElement {
  const node = document.createElement("div");
  node.dataset["adapttablePart"] = "view-item";
  node.getBoundingClientRect = rect(box);
  return node;
}

function holding(...items: readonly HTMLElement[]): HTMLElement {
  const container = document.createElement("div");
  container.append(...items);
  return container;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("measuredItemsPerLine", () => {
  it("counts the items that share the first line's top", () => {
    const tops = [0, 0, 0, 40, 40];
    const container = holding(...tops.map((top) => item({ top })));
    expect(container.querySelectorAll(VIEW_ITEM_SELECTOR)).toHaveLength(5);
    expect(measuredItemsPerLine(container, false)).toBe(3);
  });

  it("reads a windowed line's width against an item's, gaps included", () => {
    const line = holding(item({ width: 100 }));
    line.dataset["adapttablePart"] = "view-line";
    line.style.columnGap = "10px";
    line.getBoundingClientRect = rect({ width: 320 });
    expect(measuredItemsPerLine(holding(line), true)).toBe(3);
  });

  it("has no answer while nothing is drawn", () => {
    expect(measuredItemsPerLine(null, false)).toBeUndefined();
    expect(measuredItemsPerLine(holding(), false)).toBeUndefined();
    expect(measuredItemsPerLine(holding(), true)).toBeUndefined();
  });
});

describe("pageItemsOf", () => {
  const boxOf = (clientHeight: number) => {
    const box = document.createElement("div");
    Object.defineProperty(box, "clientHeight", { value: clientHeight });
    return box;
  };

  it("moves by the whole lines the box shows", () => {
    const container = holding(item({ height: 40 }));
    expect(pageItemsOf(container, boxOf(210), 3)).toBe(15);
  });

  it("takes the page's height for a box not laid out, or none", () => {
    vi.stubGlobal("innerHeight", 400);
    const container = holding(item({ height: 100 }));
    expect(pageItemsOf(container, boxOf(0), 2)).toBe(8);
    expect(pageItemsOf(container, null, 2)).toBe(8);
  });

  it("moves by one line at least", () => {
    expect(pageItemsOf(holding(item({ height: 500 })), boxOf(100), 4)).toBe(4);
    expect(pageItemsOf(null, null, 4)).toBe(4);
  });
});

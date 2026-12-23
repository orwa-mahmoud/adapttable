import { describe, expect, it, vi } from "vitest";

import {
  drawnItemSize,
  FIRST_WINDOW_VIEWPORT_PX,
  firstWindow,
} from "./firstWindow";

const ROW = 40;

describe("firstWindow", () => {
  it("draws one viewport of rows and the overscan, and holds the rest as space", () => {
    const window = firstWindow({
      count: 1000,
      estimate: () => ROW,
      overscan: 5,
    });
    const drawn = FIRST_WINDOW_VIEWPORT_PX / ROW + 5;
    expect(window.indices).toEqual(
      Array.from({ length: drawn }, (_, index) => index)
    );
    expect(window.paddingTop).toBe(0);
    expect(window.paddingBottom).toBe((1000 - drawn) * ROW);
  });

  it("draws every row of a list shorter than the viewport", () => {
    const window = firstWindow({ count: 3, estimate: () => ROW, overscan: 5 });
    expect(window.indices).toEqual([0, 1, 2]);
    expect(window.paddingBottom).toBe(0);
  });

  it("adds up rows of different heights", () => {
    const window = firstWindow({
      count: 6,
      estimate: (index) => (index % 2 === 0 ? 100 : 20),
      overscan: 0,
      viewport: 200,
    });
    expect(window.indices).toEqual([0, 1, 2]);
    expect(window.paddingBottom).toBe(20 + 100 + 20);
  });

  it("draws nothing for an empty list", () => {
    expect(
      firstWindow({ count: 0, estimate: () => ROW, overscan: 5 })
    ).toMatchObject({ indices: [], paddingBottom: 0 });
  });
});

/** An element of a table, laid out from `top` with a height of its own. */
function part(name: string, top: number, id?: string): HTMLElement {
  const element = document.createElement("div");
  element.dataset.adapttablePart = name;
  if (id !== undefined) element.dataset.rowId = id;
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, top, 320, 30)
  );
  return element;
}

function list(...items: readonly HTMLElement[]): HTMLElement {
  const root = document.createElement("div");
  const body = document.createElement("div");
  body.append(...items);
  root.append(body);
  return root;
}

describe("drawnItemSize", () => {
  it("averages the drawn items, the gap between them included", () => {
    const root = list(
      part("card", 10, "a"),
      part("card", 50, "b"),
      part("card", 130, "c")
    );
    expect(drawnItemSize(root, "card")).toBe(60);
  });

  it("reads the table's own rows, not those of a table in a detail panel", () => {
    const detail = part("row-detail", 40);
    detail.append(part("row", 41, "x"), part("row", 42, "y"));
    const root = list(part("row", 0, "a"), detail, part("row", 100, "b"));
    expect(drawnItemSize(root, "row")).toBe(100);
  });

  it("knows no size without two items or a layout", () => {
    expect(drawnItemSize(null, "row")).toBeUndefined();
    expect(drawnItemSize(list(part("row", 0, "a")), "row")).toBeUndefined();
    expect(
      drawnItemSize(list(part("row", 0, "a"), part("row", 0, "b")), "row")
    ).toBeUndefined();
  });
});

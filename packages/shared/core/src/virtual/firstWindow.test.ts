import { describe, expect, it } from "vitest";

import { FIRST_WINDOW_VIEWPORT_PX, firstWindow } from "./firstWindow";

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

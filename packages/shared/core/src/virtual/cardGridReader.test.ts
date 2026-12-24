/**
 * How many cards a line of the list holds.
 *
 * The row window counts lines of cards, so a wrong number here mounts the
 * wrong slice and holds the wrong scroll height. The browser's resolved
 * columns are the truth; the width is the fallback before they exist.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CARD_COLUMN_STYLE,
  CARD_GRID_COLUMNS,
  CARD_GRID_STYLE,
  cardListStyle,
} from "../layout/cardGrid";
import {
  observeCardGrid,
  ONE_CARD_PER_LINE,
  readCardGrid,
  sameCardGrid,
} from "./cardGridReader";

/** A list whose computed style is the given one, `clientWidth` px wide. */
function list(style: Partial<CSSStyleDeclaration>, clientWidth = 0): Element {
  const element = document.createElement("ul");
  Object.defineProperty(element, "clientWidth", { value: clientWidth });
  const real = globalThis.getComputedStyle;
  vi.spyOn(globalThis, "getComputedStyle").mockImplementation((target) =>
    target === element
      ? ({
          display: "grid",
          gridTemplateColumns: CARD_GRID_COLUMNS,
          rowGap: "12px",
          columnGap: "12px",
          ...style,
        } as CSSStyleDeclaration)
      : real(target)
  );
  return element;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("readCardGrid", () => {
  it("counts the columns the browser drew, and reads the gap", () => {
    expect(
      readCardGrid(list({ gridTemplateColumns: "310.5px 310.5px 310.5px" }))
    ).toEqual({ perLine: 3, gap: 12 });
  });

  it("counts a host's own columns, named lines and all", () => {
    expect(
      readCardGrid(
        list({ gridTemplateColumns: "[first] 200px [second] 200px [end]" })
      ).perLine
    ).toBe(2);
  });

  it.each([
    [390, 1],
    [587, 1],
    [588, 2],
    [960, 3],
    [1188, 4],
  ])(
    "fits a %i px list with %i cards a line before the columns resolve",
    (width, perLine) => {
      expect(readCardGrid(list({}, width)).perLine).toBe(perLine);
    }
  );

  it("does not take an unresolved rule's own pixels for drawn columns", () => {
    expect(
      readCardGrid(list({ gridTemplateColumns: "repeat(3, 100px)" }, 390))
        .perLine
    ).toBe(1);
  });

  it("counts one for a host's own flex list, however wide", () => {
    expect(readCardGrid(list({ display: "flex" }, 1200))).toEqual(
      ONE_CARD_PER_LINE
    );
  });

  it("counts one for a grid with no columns of its own", () => {
    expect(
      readCardGrid(list({ gridTemplateColumns: "none" }, 1200)).perLine
    ).toBe(1);
  });

  it("counts one before the list is laid out, and for no list", () => {
    expect(readCardGrid(list({})).perLine).toBe(1);
    expect(readCardGrid(null)).toEqual(ONE_CARD_PER_LINE);
  });

  it("reads no gap from a list that has none", () => {
    expect(
      readCardGrid(list({ gridTemplateColumns: "300px", rowGap: "normal" }))
    ).toEqual({ perLine: 1, gap: 0 });
  });
});

describe("observeCardGrid", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads the list at once, and again each time it changes size", () => {
    let resized: (() => void) | undefined;
    const disconnect = vi.fn();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe(): void {
          return undefined;
        }
        disconnect = disconnect;
      }
    );
    const report = vi.fn();
    const stop = observeCardGrid(
      list({ gridTemplateColumns: "300px 300px" }),
      report
    );
    expect(report).toHaveBeenLastCalledWith({ perLine: 2, gap: 12 });
    const reads = report.mock.calls.length;
    resized?.();
    expect(report.mock.calls).toHaveLength(reads + 1);
    stop();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("reads the list once where nothing can watch its size", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const report = vi.fn();
    const stop = observeCardGrid(
      list({ gridTemplateColumns: "300px" }),
      report
    );
    expect(report).toHaveBeenCalledTimes(1);
    expect(() => stop()).not.toThrow();
  });
});

describe("cardListStyle", () => {
  it("lays a tree out one card to a line, and any other list by its width", () => {
    expect(cardListStyle(false)).toBe(CARD_GRID_STYLE);
    expect(cardListStyle(true)).toBe(CARD_COLUMN_STYLE);
    expect(CARD_GRID_STYLE.gridTemplateColumns).toBe(
      "repeat(auto-fill, minmax(min(100%, 18rem), 1fr))"
    );
  });
});

describe("sameCardGrid", () => {
  it("tells a moved number or gap from the same read", () => {
    expect(sameCardGrid({ perLine: 2, gap: 8 }, { perLine: 2, gap: 8 })).toBe(
      true
    );
    expect(sameCardGrid({ perLine: 2, gap: 8 }, { perLine: 3, gap: 8 })).toBe(
      false
    );
    expect(sameCardGrid({ perLine: 2, gap: 8 }, { perLine: 2, gap: 12 })).toBe(
      false
    );
  });
});

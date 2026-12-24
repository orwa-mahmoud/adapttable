/** A windowed row and its open detail are measured as one item. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RowPairMeasureController } from "./rowMeasurement";

const observed = new Set<Element>();
let resized: (targets: readonly Element[]) => void = (_targets) => undefined;

class FakeResizeObserver {
  constructor(report: (entries: readonly { target: Element }[]) => void) {
    resized = (targets) => {
      report(targets.map((target) => ({ target })));
    };
  }
  observe(element: Element): void {
    observed.add(element);
  }
  unobserve(element: Element): void {
    observed.delete(element);
  }
  disconnect(): void {
    observed.clear();
  }
}

/** An element of a height a test can change. */
function box(height: number): { element: Element; grow: (to: number) => void } {
  const element = document.createElement("tr");
  let now = height;
  element.getBoundingClientRect = () => new DOMRect(0, 0, 100, now);
  return {
    element,
    grow: (to) => {
      now = to;
    },
  };
}

beforeEach(() => {
  observed.clear();
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("RowPairMeasureController", () => {
  it("reports a row with its open detail, and the row alone once it closes", () => {
    const resizeItem = vi.fn();
    const pairs = new RowPairMeasureController(resizeItem);
    const stop = pairs.connect();
    const row = box(56);
    const detail = box(244);

    pairs.attach(3, "row", row.element);
    expect(resizeItem).toHaveBeenLastCalledWith(3, 56);
    pairs.attach(3, "detail", detail.element);
    expect(resizeItem).toHaveBeenLastCalledWith(3, 300);

    detail.grow(344);
    resized([detail.element]);
    expect(resizeItem).toHaveBeenLastCalledWith(3, 400);

    pairs.attach(3, "detail", null);
    expect(resizeItem).toHaveBeenLastCalledWith(3, 56);
    expect(observed).toEqual(new Set([row.element]));

    stop();
    expect(observed.size).toBe(0);
  });

  it("watches what was drawn before it started", () => {
    const resizeItem = vi.fn();
    const pairs = new RowPairMeasureController(resizeItem);
    const row = box(40);
    pairs.attach(0, "row", row.element);
    expect(observed.size).toBe(0);
    pairs.connect();
    expect(observed).toContain(row.element);
    row.grow(60);
    resized([row.element]);
    expect(resizeItem).toHaveBeenLastCalledWith(0, 60);
  });
});

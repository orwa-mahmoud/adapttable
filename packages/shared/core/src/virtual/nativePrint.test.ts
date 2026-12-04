import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { observeTablePrint } from "./nativePrint";

function beginPrint(): void {
  window.dispatchEvent(new Event("beforeprint"));
}

function endPrint(): void {
  window.dispatchEvent(new Event("afterprint"));
}

function card(key: string, top: number): HTMLElement {
  const element = document.createElement("article");
  element.dataset.adapttablePart = "card";
  element.dataset.rowId = key;
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, top, 320, 80)
  );
  return element;
}

function scrollBox(top: number, ...cards: readonly HTMLElement[]): HTMLElement {
  const element = document.createElement("div");
  element.append(...cards);
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, top, 320, 480)
  );
  document.body.append(element);
  return element;
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ["requestAnimationFrame", "cancelAnimationFrame"],
  });
});

afterEach(() => {
  document
    .querySelectorAll('style[media="print"]')
    .forEach((node) => node.remove());
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("restores the same readable card when the kit replaces its scroll box", () => {
  const original = scrollBox(20, card("above", -80), card("active", 14));
  original.scrollTop = 535;
  original.scrollLeft = 40;
  const replacement = scrollBox(100, card("other", 20), card("active", 114));
  let current = original;
  const rendering = vi.fn();
  const cleanup = observeTablePrint(window, () => current, rendering);

  try {
    beginPrint();
    beginPrint();
    expect(rendering.mock.calls).toEqual([[true]]);
    expect(document.querySelectorAll('style[media="print"]')).toHaveLength(1);
    expect(original.getAttributeNames()).toHaveLength(1);
    expect(replacement.getAttributeNames()).toEqual([]);

    current = replacement;
    endPrint();
    endPrint();
    expect(rendering.mock.calls).toEqual([[true], [false]]);
    expect(original.getAttributeNames()).toEqual([]);

    vi.advanceTimersToNextFrame();
    expect(replacement.scrollTop).toBe(535);
    expect(replacement.scrollLeft).toBe(40);
    vi.advanceTimersToNextFrame();
    expect(replacement.scrollTop).toBe(555);
  } finally {
    cleanup();
  }
});

it("uses the original scroll position when the anchored row leaves the table", () => {
  const box = scrollBox(10, card("removed", 5));
  box.scrollTop = 420;
  const cleanup = observeTablePrint(window, () => box, vi.fn());

  try {
    beginPrint();
    endPrint();
    vi.advanceTimersToNextFrame();
    box.replaceChildren(card("remaining", 14));
    vi.advanceTimersToNextFrame();
    expect(box.scrollTop).toBe(420);
  } finally {
    cleanup();
  }
});

it("cancels the previous restore when a new print starts and cleans up on unmount", () => {
  const box = scrollBox(10);
  box.scrollTop = 300;
  const rendering = vi.fn();
  const cleanup = observeTablePrint(window, () => box, rendering);

  beginPrint();
  endPrint();
  box.scrollTop = 100;
  beginPrint();
  vi.advanceTimersToNextFrame();
  expect(box.scrollTop).toBe(100);
  expect(document.querySelectorAll('style[media="print"]')).toHaveLength(1);
  cleanup();
  expect(box.getAttributeNames()).toEqual([]);
  beginPrint();
  endPrint();
  expect(rendering.mock.calls).toEqual([[true], [false], [true]]);
});

it("ignores scroll restoration when the table no longer has a scroll box", () => {
  const box = scrollBox(10);
  box.scrollTop = 300;
  let current: HTMLElement | null = box;
  const rendering = vi.fn();
  const cleanup = observeTablePrint(window, () => current, rendering);

  try {
    beginPrint();
    endPrint();
    current = null;
    box.scrollTop = 0;
    vi.advanceTimersToNextFrame();
    expect(box.scrollTop).toBe(0);

    beginPrint();
    endPrint();
    expect(rendering.mock.calls).toEqual([[true], [false], [true], [false]]);
  } finally {
    cleanup();
  }
});

/** Where a kit's own panel stands beside the control that opened it. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { placeBeside } from "./placeBeside";

const WINDOW = { width: 390, height: 800 };

/**
 * A panel laid out as a browser does: as wide as its content, unless less is
 * left between its own left edge and the window's right one.
 */
function panelOf(content: { width: number; height: number }, offset = 0) {
  const panel = document.createElement("div");
  const leftOf = () => Number.parseFloat(panel.style.left) || 0;
  const widthOf = () =>
    Math.min(
      content.width,
      Number.parseFloat(panel.style.maxWidth) || Infinity,
      WINDOW.width - leftOf()
    );
  const moved = () =>
    Number.parseFloat(panel.style.transform.replace("translateX(", "")) || 0;
  Object.defineProperty(panel, "scrollHeight", { value: content.height });
  Object.defineProperty(panel, "offsetWidth", { get: widthOf });
  panel.getBoundingClientRect = () =>
    new DOMRect(
      leftOf() + offset + moved(),
      Number.parseFloat(panel.style.top) || 0,
      widthOf(),
      Math.min(
        content.height,
        Number.parseFloat(panel.style.maxHeight) || Infinity
      )
    );
  return panel;
}

/** A button of 80 by 32 pixels. */
function buttonAt(left: number, top: number): HTMLElement {
  const button = document.createElement("button");
  button.getBoundingClientRect = () => new DOMRect(left, top, 80, 32);
  return button;
}

describe("placeBeside", () => {
  beforeEach(() => {
    vi.stubGlobal("innerHeight", WINDOW.height);
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(
      WINDOW.width
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("keeps a panel as wide as its content beside a button near the edge", () => {
    const panel = panelOf({ width: 320, height: 200 });
    placeBeside(panel, buttonAt(290, 100), "rtl");
    expect(panel.offsetWidth).toBe(320);
    expect(panel.getBoundingClientRect().right).toBe(382);
    // The page scrolls and the panel is placed again, as wide as before.
    placeBeside(panel, buttonAt(290, 60), "rtl");
    expect(panel.offsetWidth).toBe(320);
  });

  it("lines up with the end edge, or the start edge when asked", () => {
    const panel = panelOf({ width: 120, height: 200 });
    placeBeside(panel, buttonAt(200, 100), "ltr");
    expect(panel.style.left).toBe("160px");
    placeBeside(panel, buttonAt(200, 100), "rtl");
    expect(panel.style.left).toBe("200px");
    placeBeside(panel, buttonAt(200, 100), "ltr", { align: "start" });
    expect(panel.style.left).toBe("200px");
    placeBeside(panel, buttonAt(200, 100), "rtl", { align: "start" });
    expect(panel.style.left).toBe("160px");
  });

  it("opens above where a panel does not fit below", () => {
    const panel = panelOf({ width: 120, height: 300 });
    placeBeside(panel, buttonAt(200, 500));
    expect(panel.style.top).toBe("196px");
    expect(panel.style.maxHeight).toBe("488px");
  });

  it("stays below while the room there is enough", () => {
    const panel = panelOf({ width: 120, height: 300 });
    placeBeside(panel, buttonAt(200, 500), "ltr", { enough: 240 });
    expect(panel.style.top).toBe("536px");
    expect(panel.style.maxHeight).toBe("256px");
  });

  it("is no taller than asked", () => {
    const panel = panelOf({ width: 120, height: 900 });
    placeBeside(panel, buttonAt(200, 20), "ltr", { tallest: 220 });
    expect(panel.style.maxHeight).toBe("220px");
  });

  it("comes back into the window inside a transformed ancestor", () => {
    const panel = panelOf({ width: 200, height: 100 }, 150);
    placeBeside(panel, buttonAt(290, 100), "ltr");
    expect(panel.getBoundingClientRect().right).toBe(382);
  });

  it("leaves a panel of a document without a window alone", () => {
    const panel = document.implementation
      .createHTMLDocument()
      .createElement("div");
    placeBeside(panel, buttonAt(200, 100));
    expect(panel.style.top).toBe("");
  });
});

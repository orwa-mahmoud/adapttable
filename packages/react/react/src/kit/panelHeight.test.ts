/** How tall a panel under its button may be, so its last button is in reach. */
import { afterEach, describe, expect, it, vi } from "vitest";

import { openingSide, roomBeside } from "./panelHeight";

/** A button whose lower edge stands `bottom` pixels down the window. */
function buttonAt(bottom: number): Element {
  const button = document.createElement("button");
  button.getBoundingClientRect = () => new DOMRect(0, bottom - 32, 80, 32);
  return button;
}

describe("roomBeside", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("ends a panel above the window's bottom edge", () => {
    vi.stubGlobal("innerHeight", 400);
    expect(roomBeside(buttonAt(100), 360)).toBe(292);
    // What the kit's popover adds around the panel is kept clear as well.
    expect(roomBeside(buttonAt(100), 360, 24)).toBe(268);
  });

  it("takes the room above a button that stands at the bottom", () => {
    vi.stubGlobal("innerHeight", 400);
    expect(roomBeside(buttonAt(380), 360)).toBe(340);
  });

  it("keeps a panel usable in a window with no room on either side", () => {
    vi.stubGlobal("innerHeight", 150);
    expect(roomBeside(buttonAt(90), 360)).toBe(120);
  });

  it("never grows past the panel's own height, and starts there", () => {
    vi.stubGlobal("innerHeight", 2000);
    expect(roomBeside(buttonAt(32), 360)).toBe(360);
    expect(roomBeside(null, 360)).toBe(360);
  });
});

describe("openingSide", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    [100, "bottom"],
    // 300 px below and 468 above.
    [500, "top"],
    [780, "top"],
  ] as const)("opens from a button at %d px on the %s", (bottom, side) => {
    vi.stubGlobal("innerHeight", 800);
    expect(openingSide(buttonAt(bottom))).toBe(side);
  });

  it("stays below in a short window with no more room above", () => {
    vi.stubGlobal("innerHeight", 300);
    expect(openingSide(buttonAt(100))).toBe("bottom");
    expect(openingSide(null)).toBe("bottom");
  });
});

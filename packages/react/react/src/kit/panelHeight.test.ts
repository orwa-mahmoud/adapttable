/** How tall a panel under its button may be, so its last button is in reach. */
import { afterEach, describe, expect, it, vi } from "vitest";

import { spaceBelow } from "./panelHeight";

/** A button whose lower edge stands `bottom` pixels down the window. */
function buttonAt(bottom: number): Element {
  const button = document.createElement("button");
  button.getBoundingClientRect = () => new DOMRect(0, bottom - 32, 80, 32);
  return button;
}

describe("spaceBelow", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("ends a panel above the window's bottom edge", () => {
    vi.stubGlobal("innerHeight", 400);
    expect(spaceBelow(buttonAt(100), 360)).toBe(292);
    // What the kit's popover adds around the panel is kept clear as well.
    expect(spaceBelow(buttonAt(100), 360, 24)).toBe(268);
  });

  it("keeps a panel usable when the button stands at the bottom", () => {
    vi.stubGlobal("innerHeight", 400);
    expect(spaceBelow(buttonAt(380), 360)).toBe(120);
  });

  it("never grows past the panel's own height, and starts there", () => {
    vi.stubGlobal("innerHeight", 2000);
    expect(spaceBelow(buttonAt(32), 360)).toBe(360);
    expect(spaceBelow(null, 360)).toBe(360);
  });
});

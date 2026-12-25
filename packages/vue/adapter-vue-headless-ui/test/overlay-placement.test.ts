import { afterEach, describe, expect, it, vi } from "vitest";

import { placeOverlay } from "../src/controls/overlay";

afterEach(() => vi.restoreAllMocks());

/** A panel of 100 px beside a button of 40 by 20 px, in a window 768 px tall. */
function place(top: number, dir: "ltr" | "rtl", height = 100, role = "dialog") {
  const panel = document.createElement("div");
  const anchor = document.createElement("button");
  panel.setAttribute("role", role);
  vi.spyOn(anchor, "getBoundingClientRect").mockReturnValue(
    new DOMRect(200, top, 40, 20)
  );
  vi.spyOn(panel, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 100, height)
  );
  placeOverlay(panel, anchor, dir, "start");
  return panel.style;
}

describe("a panel beside its button", () => {
  it("opens under it, or above where there is no room below", () => {
    expect(place(100, "ltr").top).toBe("124px");
    const above = place(700, "ltr", 300);
    expect(above.top).toBe("396px");
    expect(above.maxBlockSize).toBe("560px");
  });

  it("is held to the edge its direction starts at", () => {
    expect(place(100, "ltr").left).toBe("200px");
    expect(place(100, "rtl").left).toBe("140px");
  });

  it("is at least as wide as its button when it is a select's list", () => {
    expect(place(100, "ltr", 100, "listbox").minInlineSize).toBe("40px");
    expect(place(100, "ltr").minInlineSize).toBeFalsy();
  });
});

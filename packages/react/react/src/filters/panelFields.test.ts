import { describe, expect, it } from "vitest";

import { panelDrawsFields } from "./panelFields";

describe("panelDrawsFields", () => {
  it("leaves the fields to the headers only while there are header cells", () => {
    for (const headed of [
      { headerFilters: true },
      { filtersMode: "header" as const },
    ]) {
      expect(panelDrawsFields(headed, false)).toBe(false);
      expect(panelDrawsFields(headed, true)).toBe(true);
    }
    expect(panelDrawsFields({}, false)).toBe(true);
  });

  it("follows an explicit choice in both layouts", () => {
    for (const cards of [true, false]) {
      expect(
        panelDrawsFields({ headerFilters: true, filterFields: true }, cards)
      ).toBe(true);
      expect(panelDrawsFields({ filterFields: false }, cards)).toBe(false);
    }
  });
});

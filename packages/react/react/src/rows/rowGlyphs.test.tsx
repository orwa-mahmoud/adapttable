import { describe, expect, it } from "vitest";

import { rowActionIcon, rowEditIcon } from "./rowGlyphs";

const GLYPHS = { remove: "kit remove", "row-edit-save": "kit save" };

describe("rowActionIcon", () => {
  it("takes the host's icon, then the kit's for that key", () => {
    expect(rowActionIcon({ key: "remove", icon: "mine" }, GLYPHS)).toBe("mine");
    expect(rowActionIcon({ key: "remove" }, GLYPHS)).toBe("kit remove");
    expect(rowActionIcon({ key: "archive" }, GLYPHS)).toBeUndefined();
  });
});

describe("rowEditIcon", () => {
  it("takes the host's icon, then the kit's for that part", () => {
    expect(rowEditIcon("row-edit-save", "mine", GLYPHS)).toBe("mine");
    expect(rowEditIcon("row-edit-save", undefined, GLYPHS)).toBe("kit save");
    expect(rowEditIcon("other", undefined, GLYPHS)).toBeUndefined();
  });

  it("shows the caption when the host turns the icon off", () => {
    expect(rowEditIcon("row-edit-save", false, GLYPHS)).toBeUndefined();
  });
});

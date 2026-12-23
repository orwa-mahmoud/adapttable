import { describe, expect, it } from "vitest";

import { layoutNeedsFeature } from "./unappliedColumnLayout";

describe("layoutNeedsFeature", () => {
  it("is false when no layout is passed", () => {
    expect(layoutNeedsFeature(undefined)).toBe(false);
  });

  it("is false for a layout with nothing hidden, ordered, pinned or sized", () => {
    expect(layoutNeedsFeature({})).toBe(false);
    expect(
      layoutNeedsFeature({ hidden: [], order: [], pinned: {}, widths: {} })
    ).toBe(false);
  });

  it("is false for display names alone, which every table applies", () => {
    expect(layoutNeedsFeature({ names: { name: "Account owner" } })).toBe(
      false
    );
  });

  it("is true for a hidden column", () => {
    expect(layoutNeedsFeature({ hidden: ["note"] })).toBe(true);
  });

  it("is true for an order", () => {
    expect(layoutNeedsFeature({ order: ["team", "name"] })).toBe(true);
  });

  it("is true for a pin", () => {
    expect(layoutNeedsFeature({ pinned: { name: "start" } })).toBe(true);
  });

  it("is true for a width", () => {
    expect(layoutNeedsFeature({ widths: { name: 240 } })).toBe(true);
  });
});

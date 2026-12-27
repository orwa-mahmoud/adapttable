import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetDevWarnings } from "../utils/devWarn";
import type { ColumnLayoutState } from "./columnLayoutModel";
import { warnUnappliedColumnLayout } from "./unappliedColumnLayout";

describe("warnUnappliedColumnLayout", () => {
  beforeEach(() => {
    resetDevWarnings();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    resetDevWarnings();
  });

  it.each<[string, Partial<ColumnLayoutState>]>([
    ["a hidden column", { hidden: ["note"] }],
    ["an order", { order: ["team", "name"] }],
    ["a pin", { pinned: { name: "start" } }],
    ["a width", { widths: { name: 240 } }],
  ])("names the feature that applies %s", (_, layout) => {
    warnUnappliedColumnLayout(layout);
    expect(console.warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining("Add `columnLayout()`")
    );
  });

  it.each<[string, Partial<ColumnLayoutState> | undefined]>([
    ["no layout", undefined],
    ["an empty layout", { hidden: [], order: [], pinned: {}, widths: {} }],
    ["display names, which every table applies", { names: { name: "Owner" } }],
    ["collapsed groups, which have their feature", { collapsedGroups: ["g"] }],
  ])("stays silent for %s", (_, layout) => {
    warnUnappliedColumnLayout(layout);
    expect(console.warn).not.toHaveBeenCalled();
  });
});

import { describe, expect, it } from "vitest";

import { VIEW_MODE_LABELS } from "../labelGroups/viewModeLabels";
import {
  activeViewMode,
  defaultViewMode,
  resolveViewModes,
  showsCards,
  VIEWS_FEATURE,
} from "./viewModes";

const board = { key: "board", label: "Board", render: "draw-board" };

describe("resolveViewModes", () => {
  it("lists the built-in modes first, then the host's", () => {
    const modes = resolveViewModes({ modes: [board] }, VIEW_MODE_LABELS);
    expect(modes.map((mode) => [mode.key, mode.label])).toEqual([
      ["table", "Table"],
      ["cards", "Cards"],
      ["board", "Board"],
    ]);
    expect(modes[2]?.host).toBe(board);
    expect(modes[0]?.host).toBeUndefined();
  });

  it("refuses a built-in key, a duplicate and an unknown default", () => {
    expect(() =>
      resolveViewModes(
        { modes: [{ ...board, key: "cards" }] },
        VIEW_MODE_LABELS
      )
    ).toThrow('views: mode key "cards" is built in; choose another key');
    expect(() =>
      resolveViewModes({ modes: [board, board] }, VIEW_MODE_LABELS)
    ).toThrow('views: mode key "board" is declared twice');
    expect(() =>
      resolveViewModes(
        { modes: [board], defaultMode: "grid" },
        VIEW_MODE_LABELS
      )
    ).toThrow('views: defaultMode "grid" is not a declared mode');
  });
});

describe("activeViewMode", () => {
  it("draws the named mode, else the default one", () => {
    const modes = resolveViewModes(
      { modes: [board], defaultMode: "board" },
      VIEW_MODE_LABELS
    );
    expect(defaultViewMode({ defaultMode: "board" })).toBe("board");
    expect(defaultViewMode({})).toBe("table");
    expect(activeViewMode(modes, "cards", "board").key).toBe("cards");
    expect(activeViewMode(modes, "stale", "board").key).toBe("board");
    expect(() => activeViewMode(modes, "stale", "gone")).toThrow(
      'views: neither "stale" nor the default "gone" is a declared mode'
    );
  });
});

describe("showsCards", () => {
  it("is true only while the built-in cards mode is shown", () => {
    const state = (mode: string) => ({
      mode,
      setMode: () => undefined,
      activeRowId: undefined,
      setActiveRow: () => undefined,
    });
    expect(showsCards(state("cards"))).toBe(true);
    expect(showsCards(state("table"))).toBe(false);
    expect(showsCards(state("board"))).toBe(false);
    expect(showsCards(undefined)).toBe(false);
  });
});

describe("VIEWS_FEATURE", () => {
  it("owns the view and active URL params and the mode strings", () => {
    expect(VIEWS_FEATURE.id).toBe("views");
    expect(VIEWS_FEATURE.urlKeys).toEqual(["view", "active"]);
    expect(VIEWS_FEATURE.labels).toBe(VIEW_MODE_LABELS);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";

import type { GridCell } from "../focus/gridFocus";
import { createFindFocus } from "./findFocus";

const ADA: GridCell = { row: 0, col: 1 };
const BEA: GridCell = { row: 4, col: 1 };

function followed() {
  const grid = {
    focusCell: vi.fn(),
    trackFocus: vi.fn(),
    selectRange: vi.fn(),
  };
  const follow = createFindFocus();
  return {
    ...grid,
    show: (
      open: boolean,
      current: GridCell | null,
      walk?: number,
      query = "a"
    ) => {
      follow({ open, query, current, walk }, grid);
    },
  };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("createFindFocus", () => {
  it("moves the position to a typed query's match and leaves focus alone", () => {
    const find = followed();
    find.show(true, ADA, 0, "a");
    find.show(true, BEA, 0, "be");
    find.show(true, BEA, 0, "bea");
    expect(find.selectRange.mock.calls).toEqual([
      [{ anchor: ADA, head: ADA }],
      [{ anchor: BEA, head: BEA }],
    ]);
    expect(find.trackFocus.mock.calls).toEqual([[ADA], [BEA]]);
    expect(find.focusCell).not.toHaveBeenCalled();
  });

  it("moves nothing when rows change under a typed query", () => {
    const find = followed();
    find.show(true, ADA, 0);
    find.selectRange.mockClear();
    find.trackFocus.mockClear();
    find.show(true, BEA, 0);
    expect(find.selectRange).not.toHaveBeenCalled();
    expect(find.trackFocus).not.toHaveBeenCalled();
    expect(find.focusCell).not.toHaveBeenCalled();
  });

  it("goes to the match once for each step", () => {
    const find = followed();
    find.show(true, ADA, 0);
    find.selectRange.mockClear();
    find.show(true, ADA, 1);
    // The rows moved under the match; nobody stepped.
    find.show(true, BEA, 1);
    expect(find.focusCell.mock.calls).toEqual([[ADA]]);
    expect(find.selectRange.mock.calls).toEqual([[{ anchor: ADA, head: ADA }]]);
    find.show(true, BEA, 2);
    expect(find.focusCell).toHaveBeenLastCalledWith(BEA);
  });

  it("goes to a link's match when its rows arrive", () => {
    const find = followed();
    find.show(true, null, 1);
    expect(find.focusCell).not.toHaveBeenCalled();
    find.show(true, ADA, 1);
    expect(find.focusCell.mock.calls).toEqual([[ADA]]);
  });

  it("goes to the last match when the bar closes under the reader's focus", () => {
    const find = followed();
    find.show(true, ADA, 0);
    find.show(false, null, 0);
    expect(find.focusCell.mock.calls).toEqual([[ADA]]);
  });

  it("leaves focus where the reader took it before the bar closed", () => {
    const search = document.body.appendChild(document.createElement("input"));
    const find = followed();
    find.show(true, ADA, 0);
    search.focus();
    find.show(false, null, 0);
    expect(find.focusCell).not.toHaveBeenCalled();
  });

  it("follows every match of a state that counts no walks", () => {
    const find = followed();
    find.show(true, ADA);
    find.show(true, BEA);
    expect(find.focusCell.mock.calls).toEqual([[ADA], [BEA]]);
  });
});

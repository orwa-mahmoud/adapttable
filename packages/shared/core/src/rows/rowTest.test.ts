import { describe, expect, it, vi } from "vitest";

import {
  boundFilter,
  everyTest,
  joinFilters,
  type RowFilter,
  rowTest,
} from "./rowTest";

/** Keeps the rows above a limit; no limit keeps every row. */
function above(): RowFilter<number, { min?: number }> {
  const filter: RowFilter<number, { min?: number }> = (row, { min }) =>
    min === undefined || row > min;
  filter.prepare = ({ min }) =>
    min === undefined ? undefined : (row) => row > min;
  return filter;
}

const ROWS = [1, 2, 3, 4, 5, 6];

describe("rowTest", () => {
  it("asks a host's own predicate for each row, with the values", () => {
    const filter = vi.fn((row: number, limit: number) => row < limit);
    const test = rowTest(filter, 3);
    expect(ROWS.filter((row) => test?.(row))).toEqual([1, 2]);
    expect(filter).toHaveBeenCalledTimes(ROWS.length);
    expect(filter).toHaveBeenLastCalledWith(6, 3);
  });

  it("has nothing to ask when no filter is given or none is set", () => {
    expect(rowTest(undefined, {})).toBeUndefined();
    expect(rowTest(above(), {})).toBeUndefined();
  });
});

describe("everyTest", () => {
  it("keeps the rows every test keeps, and skips the ones not set", () => {
    const test = everyTest<number>([
      undefined,
      (row) => row > 2,
      undefined,
      (row) => row % 2 === 0,
    ]);
    expect(ROWS.filter((row) => test?.(row))).toEqual([4, 6]);
    expect(everyTest([undefined, undefined])).toBeUndefined();
  });
});

describe("joinFilters", () => {
  it("answers for one row as it does for a whole pass", () => {
    const even = (row: number) => row % 2 === 0;
    const joined = joinFilters(() => [above(), undefined, even]);
    const test = rowTest(joined, { min: 2 });
    const kept = ROWS.filter((row) => joined(row, { min: 2 }));
    expect(kept).toEqual([4, 6]);
    expect(ROWS.filter((row) => test?.(row))).toEqual(kept);
  });

  it("reads the filters of the moment it runs", () => {
    const now: { filter?: RowFilter<number, { min?: number }> } = {};
    const joined = joinFilters(() => [now.filter]);
    expect(rowTest(joined, { min: 2 })).toBeUndefined();
    now.filter = above();
    const test = rowTest(joined, { min: 4 });
    expect(ROWS.filter((row) => test?.(row))).toEqual([5, 6]);
  });
});

describe("boundFilter", () => {
  it("keeps its own values beside filters that read others", () => {
    const joined = joinFilters<number, string>(() => [
      boundFilter(above(), { min: 3 }),
      (row, text) => text.includes(String(row)),
    ]);
    const test = rowTest(joined, "1 4 6");
    expect(ROWS.filter((row) => test?.(row))).toEqual([4, 6]);
    expect(ROWS.filter((row) => joined(row, "1 4 6"))).toEqual([4, 6]);
  });

  it("is no filter without values to filter by", () => {
    expect(boundFilter(above(), undefined)).toBeUndefined();
    expect(boundFilter(undefined, { min: 3 })).toBeUndefined();
  });
});

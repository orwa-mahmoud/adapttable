import { describe, expect, it } from "vitest";

import type { SortLevel } from "../contracts/query";
import { nextSortLevels, singleSort } from "./sortLevels";

const chain: readonly SortLevel[] = [
  { key: "name", dir: "asc" },
  { key: "age", dir: "desc" },
];

describe("nextSortLevels", () => {
  it("cycles one column: ascending, descending, cleared", () => {
    const first = nextSortLevels([], "name");
    expect(first).toEqual([{ key: "name", dir: "asc" }]);
    const second = nextSortLevels(first, "name");
    expect(second).toEqual([{ key: "name", dir: "desc" }]);
    expect(nextSortLevels(second, "name")).toEqual([]);
  });

  it("sorts another column ascending", () => {
    expect(nextSortLevels([{ key: "age", dir: "desc" }], "name")).toEqual([
      { key: "name", dir: "asc" },
    ]);
  });

  it("leaves a sort by several columns for the clicked one alone", () => {
    expect(nextSortLevels(chain, "name")).toEqual([
      { key: "name", dir: "asc" },
    ]);
  });
});

describe("singleSort", () => {
  it("is the level only while one column is sorted", () => {
    expect(singleSort([{ key: "age", dir: "desc" }])).toEqual({
      key: "age",
      dir: "desc",
    });
    expect(singleSort([])).toBeUndefined();
    expect(singleSort(chain)).toBeUndefined();
  });
});

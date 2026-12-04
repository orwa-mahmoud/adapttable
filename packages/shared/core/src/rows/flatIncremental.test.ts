import { describe, expect, it } from "vitest";

import {
  applyFlatRowPatches,
  configureFlatIncrementalView,
  createFlatIncrementalView,
} from "./flatIncremental";
import { updateRow } from "./patch";

interface Person {
  id: string;
  team: string;
  budget: number;
}

const ROWS: Person[] = [
  { id: "1", team: "Core", budget: 10 },
  { id: "2", team: "Web", budget: 20 },
  { id: "3", team: "Core", budget: 30 },
];

describe("createFlatIncrementalView", () => {
  it("filters and patches without building groups", () => {
    const view = createFlatIncrementalView(ROWS, {
      getRowId: (row) => row.id,
      filterFn: (row) => row.team === "Core",
      extra: {},
    });
    expect(view.filtered.map((row) => row.id)).toEqual(["1", "3"]);

    const next = applyFlatRowPatches<Person>(view, [
      updateRow<Person>("2", { team: "Core", budget: 40 }),
    ]);
    expect(next.filtered.map((row) => row.id)).toEqual(["1", "2", "3"]);
    expect(next.rows[1]?.budget).toBe(40);
    expect(next.rows[0]).toBe(ROWS[0]);
  });

  it("changes the sort without grouping", () => {
    const view = createFlatIncrementalView(ROWS, {
      getRowId: (row) => row.id,
      getSortValue: (row, key) => (key === "budget" ? row.budget : null),
      sortBy: "budget",
      sortDir: "asc",
    });
    expect(view.sorted.map((row) => row.id)).toEqual(["1", "2", "3"]);
    const next = configureFlatIncrementalView(view, { sortDir: "desc" });
    expect(next.sorted.map((row) => row.id)).toEqual(["3", "2", "1"]);
  });

  it("does not accept grouping settings", () => {
    const grouped = createFlatIncrementalView(ROWS, {
      getRowId: (row) => row.id,
      // @ts-expect-error grouping stays on createIncrementalView
      groupBy: "team",
    });
    expect(grouped.filtered.map((row) => row.id)).toEqual(["1", "2", "3"]);
  });
});

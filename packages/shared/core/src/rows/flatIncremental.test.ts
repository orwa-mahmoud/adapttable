import { describe, expect, it } from "vitest";

import {
  applyFlatRowPatches,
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
    expect(view.groups).toBeUndefined();
    expect(view.aggregates).toBeUndefined();
    expect(view.filtered.map((row) => row.id)).toEqual(["1", "3"]);

    const next = applyFlatRowPatches<Person>(view, [
      updateRow<Person>("2", { team: "Core", budget: 40 }),
    ]);
    expect(next.filtered.map((row) => row.id)).toEqual(["1", "2", "3"]);
    expect(next.rows[1]?.budget).toBe(40);
    expect(next.rows[0]).toBe(ROWS[0]);
  });

  it("rejects a config that groups or totals", () => {
    expect(() =>
      createFlatIncrementalView(ROWS, {
        getRowId: (row) => row.id,
        groupBy: "team",
      })
    ).toThrow(/createIncrementalView/);
    expect(() =>
      createFlatIncrementalView(ROWS, {
        getRowId: (row) => row.id,
        summaryRow: () => ({ budget: 0 }),
      })
    ).toThrow(/createIncrementalView/);
  });
});

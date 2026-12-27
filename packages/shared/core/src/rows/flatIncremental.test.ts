import { describe, expect, it } from "vitest";

import type { ExtraFilters } from "../contracts/columns";
import {
  applyFlatRowPatches,
  applyFlatRowPatchLog,
  configureFlatIncrementalView,
  createFlatIncrementalView,
  type FlatIncrementalConfig,
  type FlatIncrementalView,
} from "./flatIncremental";
import {
  applyRowPatchesToView,
  applyRowPatchLogToView,
  configureIncrementalView,
  createIncrementalView,
  type IncrementalView,
  type IncrementalViewConfig,
  incrementalViewConfig,
  incrementalViewOf,
} from "./incremental";
import {
  applyRowPatchesWithLog,
  insertRow,
  rekeyRow,
  removeRow,
  updateRow,
  upsertRow,
} from "./patch";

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
      sortLevels: [{ key: "budget", dir: "asc" }],
    });
    expect(view.sorted.map((row) => row.id)).toEqual(["1", "2", "3"]);
    const next = configureFlatIncrementalView(view, {
      sortLevels: [{ key: "budget", dir: "desc" }],
    });
    expect(next.sorted.map((row) => row.id)).toEqual(["3", "2", "1"]);
  });

  it("rejects grouping, a summary row and an aggregate spec", () => {
    const base = { getRowId: (row: Person) => row.id };
    expect(() =>
      createFlatIncrementalView(ROWS, {
        ...base,
        // @ts-expect-error grouping stays on createIncrementalView
        groupBy: "team",
      })
    ).toThrow(/grouping/);
    expect(() =>
      createFlatIncrementalView(ROWS, {
        ...base,
        // @ts-expect-error a summary row stays on createIncrementalView
        summaryRow: () => ({ budget: 1 }),
      })
    ).toThrow(/grouping/);
    expect(() =>
      createFlatIncrementalView(ROWS, {
        ...base,
        // @ts-expect-error an aggregate spec stays on createIncrementalView
        aggregateSpec: { budget: "sum" },
      })
    ).toThrow(/grouping/);
    for (const groupBy of ["", []] as const) {
      const flat = createFlatIncrementalView([...ROWS], {
        ...base,
        groupBy,
      } as FlatIncrementalConfig<Person>);
      const full = createIncrementalView([...ROWS], { ...base, groupBy });
      expect(ids(flat.sorted)).toEqual(ids(full.sorted));
      expect(full.groups).toBeUndefined();
      expect(full.aggregates).toBeUndefined();
      const configured = configureFlatIncrementalView(flat, {
        groupBy,
      } as Partial<FlatIncrementalConfig<Person>>);
      const configuredFull = configureIncrementalView(full, { groupBy });
      expect(ids(configured.sorted)).toEqual(ids(configuredFull.sorted));
      expect(configuredFull.groups).toBeUndefined();
      expect(configuredFull.aggregates).toBeUndefined();
    }

    const view = createFlatIncrementalView(ROWS, base);
    expect(() =>
      configureFlatIncrementalView(view, {
        // @ts-expect-error grouping stays on createIncrementalView
        groupBy: "team",
      })
    ).toThrow(/grouping/);
    expect(() =>
      configureFlatIncrementalView(view, {
        summaryRow: () => ({ budget: 1 }),
      } as Partial<FlatIncrementalConfig<Person>>)
    ).toThrow(/grouping/);
    expect(() =>
      configureFlatIncrementalView(view, {
        aggregateSpec: { budget: "sum" },
      } as Partial<FlatIncrementalConfig<Person>>)
    ).toThrow(/grouping/);
    expect(view.rows.map((row) => row.id)).toEqual(["1", "2", "3"]);
  });
});

const byId = (row: Person) => row.id;

function ids(rows: readonly Person[]): string[] {
  return rows.map((row) => row.id);
}

function expectReads(view: IncrementalView<Person>) {
  expect(incrementalViewOf(view.rows)).toBe(view);
  expect(incrementalViewOf(view.filtered)).toBe(view);
  expect(incrementalViewOf(view.sorted)).toBe(view);
  expect(incrementalViewConfig(view)?.getRowId).toBe(byId);
}

function expectAgree(
  flat: FlatIncrementalView<Person>,
  full: IncrementalView<Person>
) {
  expect(flat.rows).toEqual(full.rows);
  expect(flat.filtered).toEqual(full.filtered);
  expect(flat.sorted).toEqual(full.sorted);
  expect(full.groups).toBeUndefined();
  expect(full.aggregates).toBeUndefined();
  expectReads(flat as IncrementalView<Person>);
  expectReads(full);
}

describe("flat snapshot agrees with createIncrementalView", () => {
  it("keeps the same rows for a string-array extra filter", () => {
    const filterFn = (row: Person, extra: ExtraFilters): boolean => {
      const teams = extra.team;
      return Array.isArray(teams) ? teams.includes(row.team) : true;
    };
    const config = {
      getRowId: byId,
      filterFn,
      extra: { team: ["Core"] },
    };
    const flat = createFlatIncrementalView([...ROWS], config);
    const full = createIncrementalView([...ROWS], config);
    expect(ids(flat.filtered)).toEqual(["1", "3"]);
    expect(ids(flat.filtered)).toEqual(ids(full.filtered));
    const next = configureFlatIncrementalView(flat, {
      extra: { team: ["Web"] },
    });
    const nextFull = configureIncrementalView(full, {
      extra: { team: ["Web"] },
    });
    expect(ids(next.filtered)).toEqual(["2"]);
    expect(ids(next.filtered)).toEqual(ids(nextFull.filtered));
  });

  it("filters, searches and sorts the same rows", () => {
    const coreOnly = (row: Person, _extra: unknown): boolean =>
      row.team === "Core";
    const sortValue = (row: Person, key: string): string | number =>
      key === "budget" ? row.budget : row.team;
    const config = {
      getRowId: byId,
      filterFn: coreOnly,
      extra: {},
      getSearchText: (row: Person) => row.team,
      search: "core",
      getSortValue: sortValue,
      sortLevels: [{ key: "budget", dir: "desc" as const }],
    };
    const flat = createFlatIncrementalView([...ROWS], config);
    const full = createIncrementalView([...ROWS], config);
    expectAgree(flat, full);
    expect(ids(flat.sorted)).toEqual(["3", "1"]);
    expect(flat.sorted[0]).toBe(ROWS[2]);
    expect(flat.sorted[0]).toBe(full.sorted[0]);
  });

  it("reconfigures a filter and a multi-column sort the same way", () => {
    const sortValue = (row: Person, key: string): string | number =>
      key === "budget" ? row.budget : row.team;
    const keepsBigBudgets = (row: Person, _extra: unknown): boolean =>
      row.budget >= 20;
    const config = {
      getRowId: byId,
      getSortValue: sortValue,
      sortLevels: [
        { key: "team", dir: "asc" as const },
        { key: "budget", dir: "desc" as const },
      ],
    };
    const flat = configureFlatIncrementalView(
      createFlatIncrementalView([...ROWS], config),
      {
        filterFn: keepsBigBudgets,
        extra: {},
      }
    );
    const full = configureIncrementalView(
      createIncrementalView([...ROWS], config),
      {
        filterFn: keepsBigBudgets,
        extra: {},
      }
    );
    expectAgree(flat, full);
    expect(ids(flat.sorted)).toEqual(["3", "2"]);
  });

  it("applies the same patch list and the same patch log", () => {
    const config = { getRowId: byId };
    const flat = createFlatIncrementalView([...ROWS], config);
    const full = createIncrementalView([...ROWS], config);
    expect(applyFlatRowPatches(flat, [])).toBe(flat);
    expect(applyRowPatchesToView(full, [])).toBe(full);

    const edited = applyFlatRowPatches(flat, [
      updateRow<Person>("2", { budget: 41 }),
    ]);
    const editedFull = applyRowPatchesToView(full, [
      updateRow<Person>("2", { budget: 41 }),
    ]);
    expectAgree(edited, editedFull);
    expect(edited.rows[0]).toBe(ROWS[0]);
    expect(edited.rows[2]).toBe(ROWS[2]);
    expect(editedFull.rows[0]).toBe(ROWS[0]);
    expect(editedFull.rows[2]).toBe(ROWS[2]);

    const patches = [
      updateRow<Person>("2", { team: "Core", budget: 40 }),
      insertRow<Person>({ id: "4", team: "Web", budget: 5 }, 0),
      removeRow("1"),
      upsertRow<Person>({ id: "5", team: "Core", budget: 7 }),
      rekeyRow<Person>("3", { id: "3b" }),
    ];
    const patched = applyFlatRowPatches(flat, patches);
    const patchedFull = applyRowPatchesToView(full, patches);
    expectAgree(patched, patchedFull);
    expect(ids(patched.sorted)).toEqual(["4", "2", "3b", "5"]);

    const log = applyRowPatchesWithLog(
      flat.rows,
      [updateRow<Person>("1", { budget: 11 })],
      byId
    );
    const logged = applyFlatRowPatchLog(flat, log);
    const loggedFull = applyRowPatchLogToView(
      full,
      applyRowPatchesWithLog(
        full.rows,
        [updateRow<Person>("1", { budget: 11 })],
        byId
      )
    );
    expectAgree(logged, loggedFull);
    expect(logged.rows[0]?.budget).toBe(11);
    expect(logged.rows[1]).toBe(ROWS[1]);
    expect(loggedFull.rows[1]).toBe(ROWS[1]);
  });

  it("keeps grouping and totals on createIncrementalView", () => {
    const grouped = createIncrementalView(ROWS, {
      getRowId: byId,
      groupBy: "team",
    });
    expect(grouped.groups?.some((entry) => entry.kind === "group")).toBe(true);
    expect(() =>
      applyFlatRowPatches(grouped, [updateRow<Person>("2", { budget: 1 })])
    ).toThrow(/grouping/);

    const config: IncrementalViewConfig<Person> = {
      getRowId: byId,
      groupBy: "team",
      summaryRow: (rows) => ({ n: rows.length }),
      aggregateSpec: { budget: "sum" },
    };
    expect(config.groupBy).toBe("team");
    const totaled = createIncrementalView(ROWS, {
      getRowId: byId,
      aggregateSpec: { budget: "sum" },
    });
    expect(totaled.aggregates?.budget).toBe(60);
    const summarized = createIncrementalView(ROWS, {
      getRowId: byId,
      summaryRow: (rows) => ({ n: rows.length }),
    });
    expect(summarized.aggregates).toEqual({ n: 3 });
  });
});

import { describe, expect, it, vi } from "vitest";

import type { ExtraFilters } from "../contracts/columns";
import { computeFilterFacets, rowsExcludingFilter } from "./facets";
import { defaultFilterRegistry } from "./filterBuiltins";
import type { FilterDef } from "./filterDefs";
import { withFilterType } from "./filterRegistry";

interface Row {
  team: string;
  status: string;
}

const DEFS: FilterDef<Row>[] = [
  { key: "team", type: "checklist" },
  { key: "status", type: "multiSelect" },
];

const ROWS: Row[] = [
  { team: "Core", status: "active" },
  { team: "Core", status: "active" },
  { team: "Web", status: "active" },
  { team: "Web", status: "blocked" },
];

describe("rowsExcludingFilter", () => {
  it("keeps rows that only fail the named filter", () => {
    const extra = { team: ["Core"], status: ["active"] };
    const subset = rowsExcludingFilter(ROWS, extra, "team", (row, next) => {
      const teams = next.team;
      const statuses = next.status;
      const teamOk =
        !Array.isArray(teams) || teams.length === 0 || teams.includes(row.team);
      const statusOk =
        !Array.isArray(statuses) ||
        statuses.length === 0 ||
        statuses.includes(row.status);
      return teamOk && statusOk;
    });
    expect(subset.map((row) => row.team)).toEqual(["Core", "Core", "Web"]);
  });
});

describe("computeFilterFacets", () => {
  it("counts what selecting a value would keep, not what remains", () => {
    const extra = { team: ["Core"] };
    const facets = computeFilterFacets(DEFS, ROWS, extra, (row, next) => {
      const teams = next.team;
      return (
        !Array.isArray(teams) || teams.length === 0 || teams.includes(row.team)
      );
    });
    expect(facets.team).toEqual([
      { value: "Core", label: "Core", count: 2 },
      { value: "Web", label: "Web", count: 2 },
    ]);
  });

  it("skips non-checklist definitions", () => {
    const facets = computeFilterFacets(DEFS, ROWS, {}, () => true);
    expect(facets.status).toBeUndefined();
    expect(facets.team).toHaveLength(2);
  });

  it("counts a custom type whose widget is checklist", () => {
    const checklist = defaultFilterRegistry.get("checklist")!;
    const registry = withFilterType(defaultFilterRegistry, {
      ...checklist,
      type: "teams",
    });
    const facets = computeFilterFacets(
      [{ key: "team", type: "teams" }],
      ROWS,
      {},
      () => true,
      registry
    );
    expect(facets.team).toHaveLength(2);
  });
});

describe("computeFilterFacets over several checklists", () => {
  const BOTH: FilterDef<Row>[] = [
    { key: "team", type: "checklist" },
    { key: "status", type: "checklist" },
  ];
  const allows = (state: unknown, value: string) =>
    !Array.isArray(state) || state.length === 0 || state.includes(value);
  const matches = (row: Row, extra: ExtraFilters) =>
    allows(extra.team, row.team) && allows(extra.status, row.status);

  it("asks the predicate once per row while nothing is selected", () => {
    const keep = vi.fn(matches);
    const facets = computeFilterFacets(BOTH, ROWS, {}, keep);
    expect(keep).toHaveBeenCalledTimes(ROWS.length);
    expect(facets.team).toEqual([
      { value: "Core", label: "Core", count: 2 },
      { value: "Web", label: "Web", count: 2 },
    ]);
    expect(facets.status).toEqual([
      { value: "active", label: "active", count: 3 },
      { value: "blocked", label: "blocked", count: 1 },
    ]);
  });

  it("clears only its own filter for each selected checklist", () => {
    const extra = { team: ["Core"], status: ["active"] };
    const facets = computeFilterFacets(BOTH, ROWS, extra, matches);
    expect(facets.team).toEqual([
      { value: "Core", label: "Core", count: 2 },
      { value: "Web", label: "Web", count: 1 },
    ]);
    expect(facets.status).toEqual([
      { value: "active", label: "active", count: 2 },
    ]);
  });

  it("keeps a selected value that no row has, with a count of zero", () => {
    const extra = { team: ["Gone"] };
    const facets = computeFilterFacets(BOTH, ROWS, extra, matches);
    expect(facets.team).toContainEqual({
      value: "Gone",
      label: "Gone",
      count: 0,
    });
    expect(facets.status).toEqual([]);
  });

  it("counts the rows each checklist would keep on its own", () => {
    const extra = { status: ["blocked"] };
    const facets = computeFilterFacets(BOTH, ROWS, extra, matches);
    for (const def of BOTH) {
      const alone = rowsExcludingFilter(ROWS, extra, def.key, matches);
      const total = facets[def.key]!.reduce((sum, item) => sum + item.count, 0);
      expect(total).toBe(alone.length);
    }
  });
});

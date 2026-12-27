import { describe, expect, it } from "vitest";

import type { SortLevel } from "../contracts/query";
import { applyPatchLog, evaluateRows, evaluationOf } from "./evaluator";
import type { IncrementalView, IncrementalViewConfig } from "./incremental";
import { applyRowPatchesWithLog, removeRow, updateRow } from "./patch";

interface Row {
  id: string;
  team: string;
  age: number | null;
}

const TEAMS = ["Core", "Design", "", "core", "Élan"];

function row(id: number): Row {
  const age = (id * 7919) % 23;
  return {
    id: String(id),
    team: TEAMS[(id * 31) % TEAMS.length]!,
    age: age === 0 ? null : age,
  };
}

const rowsFrom = (start: number, count: number) =>
  Array.from({ length: count }, (_, index) => row(start + index));

const COLUMNS = [{ key: "team" }, { key: "age" }];
const by = (...sortLevels: SortLevel[]): IncrementalViewConfig<Row> => ({
  getRowId: (item) => item.id,
  columns: COLUMNS,
  sortLevels,
});
const over = (min: number) => ({
  extra: { min },
  filterFn: (item: Row) => (item.age ?? 0) > min,
});

const ROWS = rowsFrom(0, 200);
const FIRST = evaluateRows(ROWS, by({ key: "age", dir: "asc" }), undefined);

/** The ids a sort gives when it starts from `last`, and when it starts fresh. */
function sortedBoth(
  rows: readonly Row[],
  config: IncrementalViewConfig<Row>,
  last: IncrementalView<Row>
) {
  const ids = (view: IncrementalView<Row>) => view.sorted.map(({ id }) => id);
  return {
    started: ids(evaluateRows(rows, config, undefined, evaluationOf(last))),
    fresh: ids(evaluateRows(rows, config, undefined)),
  };
}

describe("a sort that starts from the last order", () => {
  it.each<[string, readonly Row[], IncrementalViewConfig<Row>]>([
    ["the direction turned", ROWS, by({ key: "age", dir: "desc" })],
    ["another column", ROWS, by({ key: "team", dir: "asc" })],
    [
      "a second level added",
      ROWS,
      by({ key: "age", dir: "desc" }, { key: "team", dir: "asc" }),
    ],
    [
      "values changed in a new array",
      ROWS.map((item, index) =>
        index % 9 === 0 ? { ...item, age: 40 - (index % 5) } : item
      ),
      by({ key: "age", dir: "asc" }),
    ],
    [
      "rows added at the end",
      [...ROWS, ...rowsFrom(200, 30)],
      by({ key: "age", dir: "asc" }),
    ],
    [
      "rows added at the start",
      [...rowsFrom(200, 30), ...ROWS],
      by({ key: "age", dir: "desc" }),
    ],
    ["fewer rows", ROWS.slice(40, 90), by({ key: "age", dir: "desc" })],
    ["no rows", [], by({ key: "age", dir: "desc" })],
    ["a filter set", ROWS, { ...by({ key: "age", dir: "desc" }), ...over(12) }],
  ])("orders rows as a fresh sort does: %s", (_, rows, config) => {
    const { started, fresh } = sortedBoth(rows, config, FIRST);
    expect(started).toEqual(fresh);
  });

  it("orders rows as a fresh sort does after patches", () => {
    const log = applyRowPatchesWithLog(
      ROWS,
      [
        updateRow<Row>("17", { age: 3 }),
        updateRow<Row>("120", { age: null }),
        removeRow("5"),
      ],
      (item) => item.id
    );
    const patched = applyPatchLog(FIRST, log);
    const { started, fresh } = sortedBoth(
      patched.rows,
      by({ key: "age", dir: "desc" }),
      patched
    );
    expect(started).toEqual(fresh);
    expect(started).toHaveLength(ROWS.length - 1);
  });

  it("places a large batch of equal rows in source order", () => {
    // Every third row gets the same age, so the whole batch ties.
    const log = applyRowPatchesWithLog(
      ROWS,
      ROWS.filter((_, index) => index % 3 === 0)
        .reverse()
        .map((item) => updateRow<Row>(item.id, { age: 3 })),
      (item) => item.id
    );
    const patched = applyPatchLog(FIRST, log);
    const fresh = evaluateRows(
      log.rows,
      by({ key: "age", dir: "asc" }),
      undefined
    );
    expect(patched.sorted).toEqual(fresh.sorted);
  });

  it("shows the rows of a log that starts from other rows", () => {
    const log = applyRowPatchesWithLog(
      rowsFrom(500, 20),
      [removeRow("500")],
      (item) => item.id
    );
    const patched = applyPatchLog(FIRST, log);
    expect(patched.rows).toBe(log.rows);
    expect(patched.sorted).toEqual(
      evaluateRows(log.rows, by({ key: "age", dir: "asc" }), undefined).sorted
    );
  });

  it("keeps equal rows in source order when the direction turns", () => {
    const turned = evaluateRows(
      ROWS,
      by({ key: "team", dir: "desc" }),
      undefined,
      evaluationOf(
        evaluateRows(ROWS, by({ key: "team", dir: "asc" }), undefined)
      )
    );
    const design = turned.sorted.filter((item) => item.team === "Design");
    expect(design).toEqual(ROWS.filter((item) => item.team === "Design"));
  });
});

import { describe, expect, it } from "vitest";

import { aggregate } from "../aggregate/aggregate";
import { rowsToCsv } from "../export/csv";
import { defaultFilterRegistry } from "../filters/filterBuiltins";
import { buildFilterRuntime } from "../filters/filterDefs";
import { formulaDisplay, toFormulaValue } from "../formula/evaluate";
import { createTableEngine } from "./createTableEngine";

interface Row {
  id: string;
  serial: bigint | number | null;
}

// The last two are one number once rounded to a double.
const ROWS: Row[] = [
  { id: "ten", serial: 10n },
  { id: "none", serial: null },
  { id: "nine", serial: 9n },
  { id: "half", serial: 9.5 },
  { id: "above", serial: 9007199254740993n },
  { id: "below", serial: 9007199254740992n },
];
const columns = [{ key: "serial", header: "Serial", sortable: true }];

describe("a column of whole numbers past 2^53", () => {
  it.each([
    ["asc", ["nine", "half", "ten", "below", "above", "none"]],
    ["desc", ["above", "below", "ten", "half", "nine", "none"]],
  ] as const)("sorts by value, %s", (dir, expected) => {
    const engine = createTableEngine({
      data: ROWS,
      columns,
      rowKey: (row) => row.id,
      defaults: { sortLevels: [{ key: "serial", dir }], limit: 10 },
    });
    expect(engine.rows("page").map((row) => row.id)).toEqual(expected);
  });

  it("answers a number filter", () => {
    const { filterFn } = buildFilterRuntime<Row>(
      [{ key: "serial", type: "numberRange" }],
      defaultFilterRegistry
    );
    const kept = ROWS.filter((row) =>
      filterFn(row, { serialMin: 9, serialMax: 10 })
    );
    expect(kept.map((row) => row.id)).toEqual(["ten", "nine", "half"]);
  });

  it("totals, exports and reads in a formula", () => {
    const rows = ROWS.slice(0, 3);
    expect(aggregate<Row>({ serial: "sum" })(rows)).toEqual({ serial: 19 });
    expect(aggregate<Row>({ serial: "max" })(rows)).toEqual({ serial: 10 });
    expect(rowsToCsv(rows, columns)).toBe("Serial\r\n10\r\n\r\n9");
    expect(formulaDisplay(toFormulaValue(10n))).toBe("10");
  });
});

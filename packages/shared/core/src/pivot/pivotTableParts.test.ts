import { describe, expect, it } from "vitest";

import { resolveLabels } from "../labels";
import { pivot, type PivotConfig } from "./pivotModel";
import { PIVOT_ROW_COLUMN_KEY } from "./pivotTableLayout";
import { pivotTableParts } from "./pivotTableParts";

const labels = resolveLabels({});
const ROWS = [
  { team: "Alpha", quarter: "Q1", amount: 10 },
  { team: "Beta", quarter: "Q1", amount: 30 },
  { team: "Beta", quarter: "Q2", amount: 40 },
];
const CONFIG: PivotConfig = {
  rows: ["team"],
  columns: ["quarter"],
  measures: [{ key: "amount", agg: "sum" }],
};
const FIELDS = [{ key: "amount", label: "Amount" }];

describe("pivotTableParts", () => {
  it("gives each leaf a column that reads its own cell", () => {
    const result = pivot(ROWS, CONFIG);
    const { leafColumns, table } = pivotTableParts(result, { fields: FIELDS });
    const beta = table.rows.find((row) => row.label === "Beta")!;

    expect(leafColumns[0]).toMatchObject({
      key: "pivot-0",
      header: "sum Amount",
      group: ["Q1"],
      mobileLabel: "Q1 / sum Amount",
      align: "end",
      meta: { pivotLeaf: result.columnLeaves[0] },
    });
    expect(leafColumns.map((column) => column.accessor(beta))).toEqual([
      30, 40, 70,
    ]);
    expect(leafColumns.at(-1)?.mobileLabel).toBe(
      `${labels.pivotTotal} / sum Amount`
    );
  });

  it("moves the grand total to the footer, captioned from the labels", () => {
    const { caption, rowHeaderLabel, table } = pivotTableParts(
      pivot(ROWS, CONFIG),
      { fields: FIELDS, labels: { pivotGrandTotal: "Gesamt" } }
    );

    expect(rowHeaderLabel).toBe(labels.pivotRows);
    expect(table.rows.map(caption)).toEqual(["Alpha", "Beta"]);
    expect(table.rows.map(table.rowKey)).toEqual(
      table.rows.map((row) => row.key)
    );
    expect(table.summaryRow?.()).toEqual({
      [PIVOT_ROW_COLUMN_KEY]: "Gesamt",
      "pivot-0": 40,
      "pivot-1": 40,
      "pivot-2": 80,
    });
  });

  it("has no footer without grand totals", () => {
    const result = pivot(ROWS, { ...CONFIG, grandTotals: false });
    const { table } = pivotTableParts(result, {});
    expect(table.summaryRow).toBeUndefined();
    expect(table.rows).toBe(result.rows);
  });
});

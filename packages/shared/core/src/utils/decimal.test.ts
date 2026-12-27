import { describe, expect, it } from "vitest";

import { aggregate } from "../aggregate/aggregate";
import { selectionStats } from "../focus/selectionStats";
import { evaluateFormula, formulaDisplay } from "../formula/evaluate";
import { parseFormula } from "../formula/parse";
import { pivot } from "../pivot/pivotModel";
import { decimal } from "./decimal";

const ROWS = [0.1, 0.2, 0.7].map((price, id) => ({ id, team: "a", price }));
const COLUMNS = [{ key: "price", header: "Price" }];

describe("decimal", () => {
  it.each([
    ["a sum", 0.1 + 0.2, "0.3"],
    ["a product", -1.1 * 3, "-3.3"],
    ["a long total", 6415.950000000001, "6415.95"],
  ])("drops the noise of %s", (_, value, shown) => {
    expect(String(decimal(value))).toBe(shown);
  });

  it.each([12345678.12345678, 400 / 3, 9_007_199_254_740_991, 1e-20, Infinity])(
    "keeps every digit of %s",
    (value) => {
      expect(String(decimal(value))).toBe(String(value));
    }
  );
});

describe("a total of decimal numbers has no binary noise", () => {
  it("in an aggregate", () => {
    const two = ROWS.slice(0, 2);
    expect(aggregate({ price: "sum" })(two)).toEqual({ price: 0.3 });
    expect(aggregate({ price: "avg" })(two)).toEqual({ price: 0.15 });
  });

  it("in a pivot", () => {
    const { rows } = pivot(ROWS.slice(0, 2), {
      rows: ["team"],
      columns: [],
      measures: [{ key: "price", agg: "sum" }],
    });
    expect(JSON.stringify(rows)).toContain("0.3");
    expect(JSON.stringify(rows)).not.toContain("0.30000");
  });

  it("in the selected cells and in a formula", () => {
    const stats = selectionStats({
      range: { anchor: { row: 0, col: 0 }, head: { row: 1, col: 0 } },
      rows: ROWS,
      columns: COLUMNS,
    });
    expect(stats).toMatchObject({ sum: 0.3, average: 0.15 });
    const shown = (text: string) =>
      formulaDisplay(evaluateFormula(parseFormula(text).node!, {} as never));
    expect(shown("=SUM(0.1, 0.2)")).toBe("0.3");
    expect(shown("=AVG(0.1, 0.2)")).toBe("0.15");
    expect(shown("=0.1 + 0.2")).toBe("0.3");
    expect(shown("=1.1 * 3")).toBe("3.3");
  });
});

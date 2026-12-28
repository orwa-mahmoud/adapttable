/**
 * What a binding renders a formula cell from.
 *
 * A formula column's key names no field on the row — `cost` is a derivation,
 * not a property — so the column has to carry the value itself. A binding that
 * finds no `accessor` falls back to reading the row by the column key, which
 * for a formula column is always nothing, and every cell in it draws empty.
 */
import { describe, expect, it } from "vitest";

import { buildFormulaColumns } from "./formulaColumn";

interface Row {
  id: string;
  hours: number;
  rate: number;
}

const ROW: Row = { id: "1", hours: 3, rate: 20 };

describe("a formula column's four surfaces", () => {
  it("renders, formats, sorts and exports the same derivation", () => {
    const { columns, errors, cycles } = buildFormulaColumns<Row>([
      { key: "cost", formula: "=hours * rate" },
    ]);
    expect(errors).toEqual({});
    expect(cycles).toEqual([]);
    const column = columns[0]!;
    expect(column.accessor?.(ROW)).toBe("60");
    expect(column.formatValue?.(ROW)).toBe("60");
    expect(column.exportValue?.(ROW)).toBe(60);
    // The comparator gets the number underneath the text.
    expect(column.sortValue?.(ROW)).toBe(60);
    expect(column.sortable).toBe(true);
  });

  it("shows the formatted text in the cell and sorts on the raw value", () => {
    const { columns } = buildFormulaColumns<Row>([
      {
        key: "cost",
        formula: "=hours * rate",
        format: (value) =>
          value.kind === "number" ? "$" + value.value.toFixed(2) : "",
      },
    ]);
    const column = columns[0]!;
    expect(column.accessor?.(ROW)).toBe("$60.00");
    expect(column.sortValue?.(ROW)).toBe(60);
  });

  it("draws its error in the cell rather than leaving it blank", () => {
    const { columns } = buildFormulaColumns<Row>([
      { key: "cost", formula: "=hours / 0" },
    ]);
    expect(String(columns[0]?.accessor?.(ROW))).toMatch(/#/);
  });
});

describe("formula columns that read each other", () => {
  const build = (formulas: Record<string, string>) =>
    buildFormulaColumns<Row>(
      Object.entries(formulas).map(([key, formula]) => ({ key, formula }))
    );
  const cells = (formulas: Record<string, string>) =>
    Object.fromEntries(
      build(formulas).columns.map((column) => [
        column.key,
        column.formatValue?.(ROW),
      ])
    );

  it("uses the other column's value, however long the chain", () => {
    const formulas = {
      total: "=cost + fee",
      fee: "=cost / 10",
      cost: "=hours * rate",
    };
    expect(cells(formulas)).toEqual({ total: "66", fee: "6", cost: "60" });
    expect(build(formulas).cycles).toEqual([]);
  });

  it("follows a row changed in place through a formula it reads", () => {
    const { columns } = buildFormulaColumns<{ price: number }>([
      { key: "double", formula: "=price * 2" },
      { key: "more", formula: "=double + 1" },
    ]);
    const row = { price: 5 };
    expect(columns[1]!.sortValue!(row)).toBe(11);
    row.price = 10;
    expect(columns[1]!.sortValue!(row)).toBe(21);
  });

  it("names every column of a loop and shows the loop in its cells", () => {
    // `c` closes a second loop through `b`, which the first one already passed.
    const formulas = {
      a: "=b + c",
      b: "=a + 1",
      c: "=b * 2",
      own: "=own + 1",
      reader: "=a + 1",
      cost: "=hours * rate",
    };
    expect(build(formulas).cycles).toEqual(["a", "b", "c", "own"]);
    expect(cells(formulas)).toEqual({
      a: "#CYCLE!",
      b: "#CYCLE!",
      c: "#CYCLE!",
      own: "#CYCLE!",
      // It reads the loop without being part of it.
      reader: "#CYCLE!",
      cost: "60",
    });
  });

  it("reports a formula that does not parse and draws the rest", () => {
    const formulas = { broken: "=hours *", cost: "=hours * rate" };
    expect(Object.keys(build(formulas).errors)).toEqual(["broken"]);
    expect(cells(formulas)).toEqual({ broken: "#ERROR!", cost: "60" });
  });
});

describe("a formula column's header", () => {
  it("is made from its key the way every column's is", () => {
    const { columns } = buildFormulaColumns<Row>([
      { key: "unitTotal", formula: "=hours * rate" },
      { key: "cost", header: "cost", formula: "=hours * rate" },
    ]);
    expect(columns.map((column) => column.header)).toEqual([
      "Unit Total",
      "cost",
    ]);
  });
});

import { describe, expect, it, vi } from "vitest";

import { sortRows } from "../sort/referenceSort";
import { computedColumn } from "./computed";

interface Order {
  id: string;
  quantity: number;
  unitPrice: number;
  first: string;
  last: string;
}

const ORDERS: Order[] = [
  { id: "a", quantity: 2, unitPrice: 620, first: "Ada", last: "Lovelace" },
  { id: "b", quantity: 1, unitPrice: 90, first: "Alan", last: "Turing" },
];

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function totalColumn() {
  return computedColumn<Order, number>({
    key: "total",
    header: "Total",
    deps: (row) => [row.quantity, row.unitPrice],
    value: (row) => row.quantity * row.unitPrice,
    format: (total) => money.format(total),
  });
}

describe("computed columns", () => {
  it("shows the formatted value through formatValue", () => {
    const column = totalColumn();
    expect(column.formatValue?.(ORDERS[0]!)).toBe("$1,240.00");
  });

  it("sorts by the value, not by the formatting", () => {
    const { sortValue } = totalColumn();
    if (!sortValue) throw new Error("a computed column always has a sortValue");
    const sorted = sortRows(ORDERS, sortValue, "asc");
    expect(sorted.map((row) => row.id)).toEqual(["b", "a"]);
  });

  it("exports the value a spreadsheet can use", () => {
    const column = totalColumn();
    expect(column.exportValue?.(ORDERS[0]!)).toBe(1240);
  });

  it("shows a value with no format of its own as text", () => {
    const shown = (value: unknown) =>
      computedColumn<Order, unknown>({
        key: "derived",
        deps: () => [value],
        value: () => value,
      }).formatValue?.(ORDERS[0]!);
    expect(shown("Ada")).toBe("Ada");
    expect(shown(1240)).toBe("1240");
    expect(shown(false)).toBe("false");
    expect(shown(12n)).toBe("12");
    expect(shown(new Date("2026-08-12T09:30:00.000Z"))).toBe(
      "2026-08-12T09:30:00.000Z"
    );
    expect(shown(undefined)).toBe("");
    expect(shown({ city: "London" })).toBe("");
  });

  it("leaves the cell of a date that is not one empty", () => {
    const column = computedColumn<Order, Date>({
      key: "due",
      deps: (row) => [row.id],
      value: () => new Date("not a date"),
    });
    expect(column.formatValue?.(ORDERS[0]!)).toBe("");
  });

  it("computes again when a dependency changes on the same row", () => {
    const row = { ...ORDERS[0]! };
    const column = totalColumn();
    expect(column.exportValue?.(row)).toBe(1240);
    row.quantity = 3;
    expect(column.exportValue?.(row)).toBe(1860);
  });

  it("computes once per row and reuses the result", () => {
    const value = vi.fn((row: Order) => row.quantity * row.unitPrice);
    const column = computedColumn<Order, number>({
      key: "total",
      deps: (row) => [row.quantity, row.unitPrice],
      value,
    });

    column.formatValue?.(ORDERS[0]!);
    column.sortValue?.(ORDERS[0]!);
    column.exportValue?.(ORDERS[0]!);

    expect(value).toHaveBeenCalledTimes(1);
  });
});

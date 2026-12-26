import { describe, expect, it } from "vitest";

import { resolveColumns } from "./columns/resolveColumns";
import { paintCells, paintColumn } from "./paintText";

interface Row {
  readonly balance: number;
  readonly note: string;
}
const row: Row = { balance: -5, note: "-x" };
const [byKey, byAccessor, note] = resolveColumns<Row>([
  { key: "balance" },
  { key: "balance", accessor: (r) => r.balance },
  { key: "note" },
]);

describe("paintColumn", () => {
  it("keeps a negative number's sign in front, however the column reads it", () => {
    expect(paintColumn(byKey!, row)).toBe("\u200e-5");
    expect(paintColumn(byAccessor!, row)).toBe("\u200e-5");
  });

  it("leaves text as the row holds it", () => {
    expect(paintColumn(note!, row)).toBe("-x");
  });
});

describe("paintCells", () => {
  it("keeps a negative total's sign in front, beside the cells as they were", () => {
    const cells = { balance: -5, count: 3, note: "-x" };
    expect(paintCells(cells)).toEqual({
      balance: "\u200e-5",
      count: 3,
      note: "-x",
    });
    expect(cells.balance).toBe(-5);
  });

  it("hands back the same cells when none is negative", () => {
    const cells = { balance: 5 };
    expect(paintCells(cells)).toBe(cells);
    expect(paintCells(undefined)).toBeUndefined();
  });
});

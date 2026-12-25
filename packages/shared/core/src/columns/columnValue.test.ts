import { describe, expect, it } from "vitest";

import type { ColumnMetadata } from "../contracts/columns";
import { columnValue, storedValue } from "./columnValue";
import { type ResolvableColumn, resolveColumnDefaults } from "./resolveColumns";

interface Row {
  id: string;
  budget: number;
  due: Date;
  team: { name: string };
}

const ROW: Row = {
  id: "1",
  budget: 1240,
  due: new Date("2026-08-12T00:00:00.000Z"),
  team: { name: "Core" },
};

type Column = ColumnMetadata<Row> & ResolvableColumn<Row>;

const resolved = (column: Column) =>
  resolveColumnDefaults<Row, Column>([column])[0]!;

describe("the value a custom cell receives", () => {
  it("keeps its type when the column names only its key", () => {
    expect(columnValue(resolved({ key: "budget" }), ROW)).toBe(1240);
    expect(columnValue(resolved({ key: "due" }), ROW)).toBe(ROW.due);
    expect(columnValue(resolved({ key: "team" }), ROW)).toBe(ROW.team);
    expect(columnValue(resolved({ key: "team.name" }), ROW)).toBe("Core");
  });

  it("is what the column's own accessor returns when it has one", () => {
    const column = resolved({
      key: "budget",
      accessor: (row) => row.budget * 2,
    });
    expect(columnValue(column, ROW)).toBe(2480);
    // Only a generated accessor stands in for a value behind it.
    expect(storedValue(column, ROW)).toBeUndefined();
  });

  it("is nothing for a column without an accessor", () => {
    expect(columnValue({}, ROW)).toBeUndefined();
  });
});

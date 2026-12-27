/**
 * A column's cell as text.
 */
import { describe, expect, it } from "vitest";

import type { ColumnModel } from "../contracts/columns";
import { columnText } from "./columnText";
import { cellsDrawnOutside } from "./columnValue";

interface Row {
  id: string;
  name: string;
  budget: number;
  active: boolean;
  due: Date;
  nested: { city: string };
  missing?: string;
}

const ROW: Row = {
  id: "1",
  name: "Ada",
  budget: 1240,
  active: true,
  due: new Date("2026-08-12T09:30:00.000Z"),
  nested: { city: "London" },
};

describe("columnText", () => {
  it("uses formatValue when the column states its own text", () => {
    const column: ColumnModel<Row> = {
      key: "budget",
      formatValue: () => "$1,240.00",
      exportValue: (row) => row.budget,
    };
    expect(columnText(column, ROW)).toBe("$1,240.00");
  });

  it("reads exportValue for derived display columns", () => {
    const column: ColumnModel<Row> = {
      key: "budget",
      exportValue: (row) => row.budget,
    };
    expect(columnText(column, ROW)).toBe("1240");
  });

  it("falls back to sortValue when there is no export value", () => {
    const column: ColumnModel<Row> = {
      key: "name",
      sortValue: (row) => row.name,
    };
    expect(columnText(column, ROW)).toBe("Ada");
  });

  it("reads the key's data path for a bare column", () => {
    expect(columnText({ key: "name" }, ROW)).toBe("Ada");
  });

  it("reaches a nested value through a dotted key", () => {
    expect(columnText({ key: "nested.city" }, ROW)).toBe("London");
  });

  it("treats an empty string as a real answer, not a miss", () => {
    const column: ColumnModel<Row> = {
      key: "name",
      exportValue: () => "",
    };
    expect(columnText(column, ROW)).toBe("");
  });

  it.each([null, undefined, ""])(
    "reads a cell the accessor leaves empty with %j as empty",
    (nothing) => {
      const column: ColumnModel<Row> = {
        key: "name",
        accessor: () => nothing,
        sortValue: (row) => row.name,
      };
      expect(columnText(column, ROW)).toBe("");
    }
  );

  it("reads the value behind a cell that the column's own renderer draws", () => {
    const column = { key: "name", accessor: () => null };
    const draw = () => "drawn";
    // Each binding names its renderer, which core's own column does not know.
    for (const drawn of [{ Cell: draw }, { cell: draw }])
      expect(columnText({ ...column, ...drawn }, ROW)).toBe("Ada");
  });

  it("reads the value behind a cell the host draws outside the column", () => {
    const column = { key: "name", accessor: () => null };
    cellsDrawnOutside([column]);
    // A copy of the column, as a layout makes one, is drawn as well.
    expect(columnText({ ...column }, ROW)).toBe("Ada");
  });

  it("reads the value behind a cell drawn as something else than text", () => {
    const column: ColumnModel<Row> = {
      key: "name",
      accessor: () => ({ drawn: true }),
    };
    expect(columnText(column, ROW)).toBe("Ada");
  });

  it("never returns undefined, whatever the column does", () => {
    const column: ColumnModel<Row> = {
      key: "missing",
      sortValue: () => null,
      exportValue: () => undefined,
    };
    expect(columnText(column, ROW)).toBe("");
  });
});

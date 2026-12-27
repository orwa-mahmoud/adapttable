/** antd builds its own row: each one states whether it is selected. */
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataTable, kit } from "./data-table.test-utils";
import type { ColumnDef } from "./index";

interface Row {
  id: string;
  name: string;
}
const ROWS: Row[] = [
  { id: "a", name: "Alice" },
  { id: "b", name: "Bob" },
];
const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name },
];
const rowKey = (row: Row) => row.id;
const bulkActions = [{ key: "x", label: "X", onClick: () => undefined }];
const rowOf = (name: string) => screen.getByText(name).closest("tr")!;
const checkboxOf = (name: string) =>
  rowOf(name).querySelector<HTMLInputElement>('input[type="checkbox"]')!;

describe("row selection state (antd)", () => {
  it("marks the selected row, and clears it again", () => {
    kit.render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        rowKey={rowKey}
        urlSync={false}
        forceMobile={false}
        bulkActions={bulkActions}
      />
    );
    expect(rowOf("Alice")).toHaveAttribute("aria-selected", "false");
    fireEvent.click(checkboxOf("Alice"));
    expect(rowOf("Alice")).toHaveAttribute("aria-selected", "true");
    expect(rowOf("Bob")).toHaveAttribute("aria-selected", "false");
    fireEvent.click(checkboxOf("Alice"));
    expect(rowOf("Alice")).toHaveAttribute("aria-selected", "false");
  });
});

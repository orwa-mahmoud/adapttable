/** A closed tooltip or row menu leaves nothing in the document body. */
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
const rowActions = [{ key: "edit", label: "Edit", onClick: () => undefined }];
const portals = () =>
  document.querySelectorAll("[data-adapttable-color-mode]").length;

function mount(rowActionsLayout: "buttons" | "menu") {
  kit.render(
    <DataTable
      data={ROWS}
      columns={COLUMNS}
      rowKey={rowKey}
      urlSync={false}
      forceMobile={false}
      rowActions={rowActions}
      rowActionsLayout={rowActionsLayout}
    />
  );
}

describe("row action portals (Chakra)", () => {
  it("mounts none for closed tooltips", () => {
    mount("buttons");
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(2);
    expect(portals()).toBe(0);
  });

  it("mounts one menu, for the row that opened it", async () => {
    mount("menu");
    expect(portals()).toBe(0);
    fireEvent.click(
      document.querySelector('[data-adapttable-part="row-actions-trigger"]')!
    );
    expect(await screen.findByText("Edit")).toBeInTheDocument();
    expect(portals()).toBe(1);
  });
});

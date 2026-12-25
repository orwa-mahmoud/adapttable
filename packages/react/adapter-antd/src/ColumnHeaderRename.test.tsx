import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { columnHeaderRenameTests } from "../../react/test/kit/suites/columnHeaderRename";
import { DataTable, kit } from "./data-table.test-utils";

for (const test of columnHeaderRenameTests(kit)) it(test.name, test.run);

it("a press or a key in the rename field does not sort its column", () => {
  render(
    <DataTable
      data={[
        { id: "1", name: "Ada" },
        { id: "2", name: "Bea" },
      ]}
      columns={[
        { key: "name", header: "Name", sortable: true, renameable: true },
      ]}
      rowKey={(row) => row.id}
      urlSync={false}
      forceMobile={false}
      enableColumnMenu
      onColumnRename={vi.fn()}
    />
  );
  const header = document.querySelector<HTMLElement>(
    'thead [data-column-key="name"]'
  )!;
  const sorted = () => header.getAttribute("aria-sort") ?? "none";
  fireEvent.click(screen.getByRole("button", { name: "Rename column: Name" }));
  const field = screen.getByRole("textbox", { name: "Column name" });
  fireEvent.click(field);
  expect(sorted()).toBe("none");
  // antd's header reads the key by its code.
  fireEvent.keyDown(field, { key: "Enter", keyCode: 13 });
  expect(sorted()).toBe("none");
});

/** How many rows are selected is said as the selection changes. */
import { fireEvent, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { DataTable } from "./data-table.test-utils";
import { renderMantine } from "./test-utils";

it("announces the selected count", () => {
  renderMantine(
    <DataTable
      data={[
        { id: "a", name: "Alice" },
        { id: "b", name: "Bob" },
      ]}
      columns={[{ key: "name", header: "Name" }]}
      rowKey={(row) => row.id}
      urlSync={false}
      labels={{ selectedCount: (count) => `${count} chosen` }}
      bulkActions={[{ key: "go", label: "Go", onClick: () => undefined }]}
    />
  );
  fireEvent.click(screen.getAllByRole("checkbox", { name: "Select row" })[0]!);
  const count = screen.getByText("1 chosen");
  expect(count.closest("output")).not.toBeNull();
  fireEvent.click(screen.getAllByRole("checkbox", { name: "Select row" })[1]!);
  // The same live element says the new count.
  expect(count).toHaveTextContent("2 chosen");
});

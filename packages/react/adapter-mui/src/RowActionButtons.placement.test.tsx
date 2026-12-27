/** The 3-dot menu opens as MUI's own floating paper. */
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { DataTable } from "./data-table.test-utils";

it("places the row actions menu over the page, not in its flow", async () => {
  render(
    <DataTable
      data={[{ id: "a", name: "Alice" }]}
      columns={[{ key: "name", header: "Name" }]}
      rowKey={(row) => row.id}
      urlSync={false}
      rowActionsLayout="menu"
      rowActions={[{ key: "edit", label: "Edit", onClick: () => undefined }]}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  const entry = await screen.findByRole("menuitem", { name: "Edit" });
  const paper = entry.closest<HTMLElement>(
    '[data-adapttable-part="row-actions-menu"]'
  );
  expect(getComputedStyle(paper!).position).toBe("absolute");
});

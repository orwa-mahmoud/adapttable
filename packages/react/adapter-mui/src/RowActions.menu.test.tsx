import { createTheme } from "@mui/material";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { rowActionsMenuTests } from "../../react/test/kit/suites/rowActionsMenu";
import { DataTable, kit } from "./data-table.test-utils";
import { renderMui } from "./test-utils";

for (const test of rowActionsMenuTests(kit)) it(test.name, test.run);

it("draws a destructive entry in the error colour, and Escape runs nothing", async () => {
  const onRemove = vi.fn();
  renderMui(
    <DataTable
      data={[{ id: "1", name: "Ada" }]}
      columns={[{ key: "name", header: "Name" }]}
      rowKey={(row) => row.id}
      urlSync={false}
      rowActionsLayout="menu"
      rowActions={[
        { key: "copy", label: "Copy", onClick: () => undefined },
        { key: "remove", label: "Remove", color: "danger", onClick: onRemove },
      ]}
    />
  );
  fireEvent.click(screen.getByRole("button", { name: "Row actions" }));
  const remove = await screen.findByRole("menuitem", { name: "Remove" });
  const { error } = createTheme().palette;
  expect(remove).toHaveStyle({ color: error.main });
  expect(screen.getByRole("menuitem", { name: "Copy" })).not.toHaveStyle({
    color: error.main,
  });
  fireEvent.keyDown(remove, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
  expect(onRemove).not.toHaveBeenCalled();
});

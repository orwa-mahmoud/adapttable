/** A destructive bulk action takes the theme's error colour. */
import { fireEvent, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { DataTable } from "./data-table.test-utils";
import { renderMui } from "./test-utils";

it.each(["red", "danger"])("draws a %s bulk action as an error", (color) => {
  renderMui(
    <DataTable
      data={[{ id: "a", name: "Alice" }]}
      columns={[{ key: "name", header: "Name" }]}
      rowKey={(row) => row.id}
      urlSync={false}
      bulkActions={[
        { key: "remove", label: "Remove", color, onClick: () => undefined },
      ]}
    />
  );
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row" }));
  expect(screen.getByRole("button", { name: "Remove" }).className).toMatch(
    /colorError/
  );
});

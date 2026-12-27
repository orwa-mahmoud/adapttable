import { fireEvent, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { bulkActionsTests } from "../../react/test/kit/suites/bulkActions";
import { DataTable, kit } from "./data-table.test-utils";
import { renderChakra } from "./test-utils";

for (const test of bulkActionsTests(kit)) it(test.name, test.run);

it("draws an action's icon whether it is an element or a character", () => {
  renderChakra(
    <DataTable
      data={[{ id: "1", name: "Ada" }]}
      columns={[{ key: "name", header: "Name" }]}
      rowKey={(row) => row.id}
      urlSync={false}
      bulkActions={[
        { key: "star", label: "Star", icon: "★", onClick: () => undefined },
        {
          key: "flag",
          label: "Flag",
          icon: <svg data-testid="flag" />,
          onClick: () => undefined,
        },
      ]}
    />
  );
  fireEvent.click(screen.getByRole("checkbox", { name: "Select row" }));
  expect(screen.getByRole("button", { name: /Star/ })).toHaveTextContent("★");
  expect(screen.getByRole("button", { name: /Flag/ })).toContainElement(
    screen.getByTestId("flag")
  );
});

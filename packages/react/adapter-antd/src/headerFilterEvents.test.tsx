import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { filters } from "./filters";
import { headerFilters } from "./header-filters";
import { DataTable } from "./index";

const ROWS = [
  { id: "ada", name: "Ada" },
  { id: "bea", name: "Bea" },
];

it("a click or Enter in a header filter's field does not sort the column", async () => {
  render(
    <DataTable
      data={ROWS}
      columns={[{ key: "name", header: "Name", sortable: true }]}
      rowKey={(row) => row.id}
      urlSync={false}
      forceMobile={false}
      features={[
        filters([{ key: "name", type: "text", label: "Name" }]),
        headerFilters(),
      ]}
    />
  );
  const header = screen.getByRole("columnheader", { name: /Name/ });
  const trigger = header.querySelector(
    '[data-adapttable-part="filter-header-trigger"]'
  )!;
  fireEvent.click(trigger);
  const field = await screen.findByRole("textbox", { name: /Name|Value/ });
  fireEvent.click(field);
  fireEvent.keyDown(field, { key: "Enter" });
  expect(header.getAttribute("aria-sort") ?? "none").toBe("none");
  expect(field.isConnected).toBe(true);
});

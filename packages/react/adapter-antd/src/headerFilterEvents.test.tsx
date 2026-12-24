import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { filters } from "./filters";
import { headerFilters } from "./header-filters";
import { DataTable } from "./index";
import { multiSort } from "./multi-sort";

const ROWS = [
  { id: "ada", name: "Ada" },
  { id: "bea", name: "Bea" },
];

/** antd's header reads the key by its code. */
const ENTER = { key: "Enter", keyCode: 13 };

/** A sortable column with a header filter and an action of the host's. */
function mountHeader() {
  render(
    <DataTable
      data={ROWS}
      columns={[
        {
          key: "name",
          header: "Name",
          sortable: true,
          headerActions: <button type="button">About</button>,
        },
      ]}
      rowKey={(row) => row.id}
      urlSync={false}
      forceMobile={false}
      features={[
        filters([{ key: "name", type: "text", label: "Name" }]),
        headerFilters(),
        multiSort(),
      ]}
    />
  );
  const header = screen.getByRole("columnheader", { name: /Name/ });
  const trigger = header.querySelector(
    '[data-adapttable-part="filter-header-trigger"]'
  )!;
  const sorted = () => header.getAttribute("aria-sort") ?? "none";
  return { header, trigger, sorted };
}

it("a click or Enter in a header filter's field does not sort the column", async () => {
  const { header, trigger, sorted } = mountHeader();
  fireEvent.click(trigger);
  const field = await screen.findByRole("textbox", { name: /Name|Value/ });
  fireEvent.click(field);
  expect(sorted()).toBe("none");
  fireEvent.keyDown(field, ENTER);
  expect(sorted()).toBe("none");
  fireEvent.click(field, { shiftKey: true });
  expect(sorted()).toBe("none");
  fireEvent.keyDown(field, { ...ENTER, shiftKey: true });
  expect(sorted()).toBe("none");
  expect(field.isConnected).toBe(true);
  // The header's own Enter still sorts.
  fireEvent.keyDown(header, ENTER);
  expect(sorted()).toBe("ascending");
});

it("Enter on the filter's button does not sort the column", () => {
  const { trigger, sorted } = mountHeader();
  fireEvent.keyDown(trigger, ENTER);
  expect(sorted()).toBe("none");
});

it("a click or Enter on the host's own header action does not sort the column", () => {
  const { sorted } = mountHeader();
  const action = screen.getByRole("button", { name: "About" });
  fireEvent.click(action);
  expect(sorted()).toBe("none");
  fireEvent.keyDown(action, ENTER);
  expect(sorted()).toBe("none");
});

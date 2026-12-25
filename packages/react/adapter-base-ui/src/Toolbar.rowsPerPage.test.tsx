/** A toolbar given `showRowsPerPage` still draws the page-size select. */
import { createMemoryAdapter, useFrontendData } from "@adapttable/react";
import { useDataTableShell } from "@adapttable/react/adapter";
import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Toolbar } from "./components/Toolbar";
import type { ColumnDef } from "./index";
import { renderBaseUi } from "./test-utils";

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = [
  { id: "a", name: "Alice" },
  { id: "b", name: "Bob" },
];
const columns: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name },
];
const noop = () => undefined;

describe("Base UI toolbar rows-per-page", () => {
  it("draws the select when the toolbar is told to and commits the new limit", () => {
    const adapter = createMemoryAdapter("");
    function ForcedToolbar() {
      const source = useFrontendData<Row>({
        data: ROWS,
        urlAdapter: adapter,
        columns,
        paginationMode: "paged",
      });
      const shell = useDataTableShell(
        { source, columns, rowKey: (row: Row) => row.id },
        () => null
      );
      return (
        <Toolbar
          {...shell.toolbarProps}
          showRowsPerPage
          filtersMode="popover"
          filtersOpen={false}
          onToggleFilters={noop}
          onFiltersTriggerPointerDown={noop}
          onCloseFilters={noop}
          loadsMore={false}
        />
      );
    }
    renderBaseUi(<ForcedToolbar />);
    const trigger = screen.getByRole("combobox", { name: "Rows per page" });
    // Base UI takes a choice only after a pointer press.
    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);
    const option = screen.getByRole("option", { name: "50" });
    fireEvent.pointerDown(option);
    fireEvent.click(option);
    expect(adapter.getSearch()).toContain("limit=50");
  });
});

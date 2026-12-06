/** A toolbar given `showRowsPerPage` still draws the page-size select. */
import { createMemoryAdapter, useFrontendData } from "@adapttable/react";
import { useDataTableShell } from "@adapttable/react/adapter";
import { createTheme, ThemeProvider } from "@mui/material";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Toolbar } from "./components/Toolbar";
import type { ColumnDef } from "./index";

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

describe("MUI toolbar rows-per-page", () => {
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
    render(
      <ThemeProvider theme={createTheme()}>
        <ForcedToolbar />
      </ThemeProvider>
    );
    fireEvent.mouseDown(screen.getByLabelText("Rows per page"));
    fireEvent.click(within(screen.getByRole("listbox")).getByText("50"));
    expect(adapter.getSearch()).toContain("limit=50");
  });
});

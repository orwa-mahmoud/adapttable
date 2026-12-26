/** A pinned column's surface follows the theme it is drawn under. */
import { createTheme, ThemeProvider } from "@mui/material";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DataTable } from "./data-table.test-utils";
import type { ColumnDef } from "./index";
import { selection } from "./selection";

interface Row {
  id: string;
  name: string;
}
const ROWS: Row[] = [{ id: "a", name: "Alice" }];
const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (r) => r.name },
];
const rowKey = (row: Row) => row.id;
const PINNED = { pinned: { name: "start" } } as const;
const themeWith = (paper: string) =>
  createTheme({ palette: { background: { paper } } });

describe("pinned paint and the theme (MUI)", () => {
  it("repaints pinned cells when the theme changes", () => {
    const table = (
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        rowKey={rowKey}
        urlSync={false}
        forceMobile={false}
        defaultColumnLayout={PINNED}
      />
    );
    const view = render(
      <ThemeProvider theme={themeWith("rgb(1, 2, 3)")}>{table}</ThemeProvider>
    );
    const style = () =>
      screen.getByText("Alice").closest("td")!.getAttribute("style");
    expect(style()).toContain("rgb(1, 2, 3)");
    view.rerender(
      <ThemeProvider theme={themeWith("rgb(4, 5, 6)")}>{table}</ThemeProvider>
    );
    expect(style()).toContain("rgb(4, 5, 6)");
    expect(style()).not.toContain("rgb(1, 2, 3)");
  });

  it("tints the selection cell with the rest of a selected row", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        rowKey={rowKey}
        urlSync={false}
        forceMobile={false}
        features={[selection({ defaultSelectedIds: ["a"] })]}
      />
    );
    const cell = screen.getByText("Alice").closest("tr")!.querySelector("td");
    expect(cell!.getAttribute("style")).toContain("--adapttable-pin-tint");
  });
});

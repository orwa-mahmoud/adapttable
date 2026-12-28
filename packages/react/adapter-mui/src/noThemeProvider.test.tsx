import { createTheme, ThemeProvider, useTheme } from "@mui/material";
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "./index";

const Look = () => {
  const theme = useTheme();
  return (
    <b data-testid="look">
      {`${theme.palette.primary.main} ${Boolean(theme.vars)}`}
    </b>
  );
};
const table = (
  <DataTable
    data={[{ id: "1" }]}
    columns={[{ key: "id", header: "Id", Cell: () => <Look /> }]}
    rowKey={(row) => row.id}
  />
);

afterEach(() => vi.restoreAllMocks());

describe("the theme inside the table", () => {
  it("is MUI's own without a ThemeProvider, and nothing is reported", () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(table);
    expect(said).not.toHaveBeenCalled();
    expect(document.querySelector("[data-testid=look]")).toHaveTextContent(
      `${createTheme().palette.primary.main} false`
    );
  });

  it("is the app's own, with its CSS variables", () => {
    const theme = createTheme({
      cssVariables: true,
      palette: { primary: { main: "#123456" } },
    });
    render(<ThemeProvider theme={theme}>{table}</ThemeProvider>);
    expect(document.querySelector("[data-testid=look]")).toHaveTextContent(
      "#123456 true"
    );
  });
});

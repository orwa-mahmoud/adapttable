import {
  defaultFilterRegistry,
  defaultLabels,
  textFilterSpecs,
} from "@adapttable/react/adapter";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FilterFields } from "./components/AutoFilterForm";
import { DataTable } from "./data-table.test-utils";
import {
  filtersDeclared,
  filtersWith,
  rangeFilterWidget,
  textFilterWidget,
} from "./filters";
import { renderMantine as render } from "./test-utils";

interface Row {
  id: string;
  name: string;
  age: number;
}
const ROWS: Row[] = [
  { id: "1", name: "Ada", age: 36 },
  { id: "2", name: "Alan", age: 41 },
];
const COLS = [
  { key: "name", header: "Name", accessor: (r: Row) => r.name },
  { key: "age", header: "Age", accessor: (r: Row) => r.age },
];
const source = {
  extra: {},
  setExtra: vi.fn(),
  setExtras: vi.fn(),
  allFilteredRows: ROWS,
};

describe("filtersWith (mantine)", () => {
  it("draws each field with the widget composed for its kind", async () => {
    const filters = filtersWith([textFilterWidget, rangeFilterWidget]);
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        features={[
          filters<Row>([
            { key: "name", label: "Name", type: "text" },
            { key: "age", label: "Age", type: "numberRange" },
          ]),
        ]}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /filters/i }));
    await waitFor(() => {
      expect(
        document.querySelectorAll('[data-adapttable-part="filter-field"]')
      ).toHaveLength(2);
    });
  });

  it("filters by the types a table declares, and draws no field for another", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const filters = filtersDeclared([textFilterWidget], textFilterSpecs());
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(r) => r.id}
        urlSync={false}
        features={[
          filters<Row>([
            { key: "name", label: "Name", type: "text" },
            { key: "age", label: "Age", type: "numberRange" },
          ]),
        ]}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /filters/i }));
    fireEvent.change(await screen.findByRole("textbox", { name: "Name" }), {
      target: { value: "Alan" },
    });
    await waitFor(() => expect(screen.queryByText("Ada")).toBeNull());
    expect(screen.getAllByText("Alan").length).toBeGreaterThan(0);
    expect(
      document.querySelectorAll('[data-adapttable-part="filter-field"]')
    ).toHaveLength(1);
    expect(warn.mock.calls.flat().join(" ")).toContain("numberRange");
    warn.mockRestore();
  });

  it("names the filter and the widget it lacks", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() =>
      render(
        <FilterFields
          defs={[{ key: "status", label: "Status", type: "select" }]}
          source={source}
          labels={defaultLabels}
          registry={defaultFilterRegistry}
          widgets={[textFilterWidget]}
        />
      )
    ).toThrow('filter "status" of type "select" draws the "select" widget');
    vi.mocked(console.error).mockRestore();
  });
});

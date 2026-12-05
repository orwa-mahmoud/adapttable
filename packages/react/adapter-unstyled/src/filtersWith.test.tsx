import {
  defaultFilterRegistry,
  defaultLabels,
  rangeFilterSpecs,
  textFilterSpecs,
} from "@adapttable/react/adapter";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FilterFields } from "./components/AutoFilterForm";
import { DataTable } from "./data-table.test-utils";
import {
  booleanFilterWidget,
  filtersDeclared,
  filtersWith,
  multiSelectFilterWidget,
  rangeFilterWidget,
  selectFilterWidget,
  textFilterWidget,
} from "./filters";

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

describe("filtersWith (unstyled)", () => {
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

  it("names the filter and the widget it lacks", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() =>
      render(
        <FilterFields
          defs={[{ key: "status", label: "Status", type: "select" }]}
          source={source}
          labels={defaultLabels}
          registry={defaultFilterRegistry}
          classNames={{}}
          widgets={[textFilterWidget]}
        />
      )
    ).toThrow('filter "status" of type "select" draws the "select" widget');
    vi.mocked(console.error).mockRestore();
  });
});

describe("filtersDeclared (unstyled)", () => {
  it("filters the rows and shows a chip for the declared text type", async () => {
    const filters = filtersDeclared([textFilterWidget], textFilterSpecs());
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(row) => row.id}
        urlSync={false}
        features={[
          filters<Row>([{ key: "name", label: "Name", type: "text" }]),
        ]}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /filters/i }));
    const input = await waitFor(() => {
      const field = document.querySelector<HTMLInputElement>(
        '[data-adapttable-part="filter-input"]'
      );
      expect(field).not.toBeNull();
      return field!;
    });
    fireEvent.change(input, { target: { value: "Ada" } });
    await waitFor(() => {
      expect(
        [...document.querySelectorAll("tbody [data-row-id]")].map((row) =>
          row.getAttribute("data-row-id")
        )
      ).toEqual(["1"]);
    });
    expect(
      document.querySelector('[data-adapttable-part="chip"]')?.textContent
    ).toContain("Ada");
  });

  it("throws when a declared spec has no widget and no render", () => {
    expect(() =>
      filtersDeclared([textFilterWidget], rangeFilterSpecs())
    ).toThrow(/"numberRange" draws "numberRange"/);
  });

  it("warns and keeps every row for an unsupported filter type", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const filters = filtersDeclared([textFilterWidget], []);
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(row) => row.id}
        urlSync={false}
        features={[
          filters<Row>([
            { key: "name", label: "Name", type: "declared-missing" },
          ]),
        ]}
      />
    );
    await waitFor(() => {
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('Unknown filter type "declared-missing"')
      );
    });
    warn.mockRestore();
  });

  it("draws no field and keeps every row when the type was not declared", async () => {
    const filters = filtersDeclared([textFilterWidget], []);
    render(
      <DataTable
        data={ROWS}
        columns={COLS}
        rowKey={(row) => row.id}
        urlSync={false}
        features={[
          filters<Row>([
            { key: "name", label: "Name", type: "declared-missing" },
          ]),
        ]}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /filters/i }));
    await waitFor(() => {
      expect(
        document.querySelector('[data-adapttable-part="filters-form"]')
      ).not.toBeNull();
    });
    expect(
      document.querySelectorAll('[data-adapttable-part="filter-field"]')
    ).toHaveLength(0);
    expect(document.querySelector('[data-adapttable-part="chip"]')).toBeNull();
    expect(
      [...document.querySelectorAll("tbody [data-row-id]")].map((row) =>
        row.getAttribute("data-row-id")
      )
    ).toEqual(["1", "2"]);
  });
});

describe("unstyled widgets on their own", () => {
  it.each([
    ["text", textFilterWidget, { key: "name", label: "Name", type: "text" }],
    [
      "boolean",
      booleanFilterWidget,
      { key: "on", label: "On", type: "boolean" },
    ],
    [
      "select",
      selectFilterWidget,
      { key: "team", label: "Team", type: "select", options: [] },
    ],
    [
      "multiSelect",
      multiSelectFilterWidget,
      { key: "tags", label: "Tags", type: "multiSelect", options: [] },
    ],
    [
      "range",
      rangeFilterWidget,
      { key: "age", label: "Age", type: "numberRange" },
    ],
  ] as const)(
    "draws the %s widget without class overrides",
    (_, widget, def) => {
      const Widget = widget.render;
      render(<Widget def={def} source={source} labels={defaultLabels} />);
      expect(
        document.querySelector('[data-adapttable-part="filter-field"]')
      ).not.toBeNull();
    }
  );
});

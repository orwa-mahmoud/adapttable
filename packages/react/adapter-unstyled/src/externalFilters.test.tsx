import { createMemoryAdapter } from "@adapttable/react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "./DataTable";
import { filters } from "./filters";
import { headerFilters } from "./header-filters";

interface Invoice {
  id: string;
  number: string;
  status: string;
  team: string;
}

const ROWS: Invoice[] = [
  { id: "1", number: "100", status: "unpaid", team: "core" },
  { id: "2", number: "200", status: "paid", team: "web" },
];

const COLUMNS = [
  { key: "number", header: "Number", accessor: (row: Invoice) => row.number },
  { key: "status", header: "Status", accessor: (row: Invoice) => row.status },
  { key: "team", header: "Team", accessor: (row: Invoice) => row.team },
];

const OPTIONS = [
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
  { value: "core", label: "Core" },
  { value: "web", label: "Web" },
];

const STATUS = {
  key: "status",
  type: "select" as const,
  label: "Status",
  external: true,
  options: OPTIONS.filter(
    (option) => option.value === "unpaid" || option.value === "paid"
  ),
};
const TEAM = {
  key: "team",
  type: "select" as const,
  label: "Team",
  options: OPTIONS.filter(
    (option) => option.value === "core" || option.value === "web"
  ),
};

function part(name: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `[data-adapttable-part="${name}"]`
  );
}

function labels(): string[] {
  return [
    ...document.querySelectorAll("[data-adapttable-part='filter-label']"),
  ].map((node) => node.textContent?.trim() ?? "");
}

afterEach(() => {
  cleanup();
});

describe("external filters", () => {
  it("shows only the drawn filter in the popover and the tree", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        rowKey={(row) => row.id}
        urlSync={false}
        features={[filters<Invoice>([STATUS, TEAM])]}
      />
    );
    fireEvent.click(part("filters-button")!);
    expect(labels()).toContain("Team");
    expect(labels()).not.toContain("Status");
    expect(part("filter-tree")?.textContent).not.toContain("Status");
  });

  it("leaves an external filter off the header funnel", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        rowKey={(row) => row.id}
        urlSync={false}
        features={[filters<Invoice>([STATUS, TEAM]), headerFilters()]}
      />
    );
    expect(
      document.querySelector(
        '[data-column-key="status"] [data-adapttable-part="filter-header-trigger"]'
      )
    ).toBeNull();
    expect(
      document.querySelector(
        '[data-column-key="team"] [data-adapttable-part="filter-header-trigger"]'
      )
    ).not.toBeNull();
  });

  it("draws no Filters button when every filter is external", () => {
    render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        rowKey={(row) => row.id}
        urlSync={false}
        features={[
          filters<Invoice>([{ ...STATUS }, { ...TEAM, external: true }]),
        ]}
      />
    );
    expect(part("filters-button")).toBeNull();
  });

  it("keeps the chip and the narrowed rows for an external filter read from the URL", () => {
    const adapter = createMemoryAdapter("f_status=unpaid");
    render(
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        rowKey={(row) => row.id}
        urlAdapter={adapter}
        features={[filters<Invoice>([STATUS, TEAM])]}
      />
    );
    const rowIds = () =>
      [...document.querySelectorAll("[data-row-id]")].map((row) =>
        row.getAttribute("data-row-id")
      );
    expect(rowIds()).toEqual(["1"]);
    expect(part("chips")?.textContent).toContain("Unpaid");
    expect(adapter.getSearch()).toContain("f_status=unpaid");
    fireEvent.click(part("chip-remove")!);
    expect(rowIds()).toEqual(["1", "2"]);
    expect(adapter.getSearch()).not.toContain("f_status=unpaid");
  });
});

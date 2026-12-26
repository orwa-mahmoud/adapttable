import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import { DataTable, type DataTableProps } from "../src";
import { filters } from "../src/filters";
import { headerFilters } from "../src/header-filters";
import { urlState } from "../src/url-state";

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

function filterDefs(allExternal: boolean) {
  return [
    {
      key: "status",
      type: "select" as const,
      label: "Status",
      external: true,
      options: [
        { value: "unpaid", label: "Unpaid" },
        { value: "paid", label: "Paid" },
      ],
    },
    {
      key: "team",
      type: "select" as const,
      label: "Team",
      external: allExternal,
      options: [
        { value: "core", label: "Core" },
        { value: "web", label: "Web" },
      ],
    },
  ];
}

function memorySearch(initial: string) {
  let search = initial.replace(/^\?/, "");
  return {
    getSearch: () => search,
    setSearch(next: string) {
      search = next.replace(/^\?/, "");
    },
    subscribe() {
      return () => undefined;
    },
  };
}

const releases: (() => void)[] = [];
afterEach(() => releases.splice(0).forEach((release) => release()));

function mount(props: Partial<DataTableProps<Invoice>>) {
  const root = document.createElement("div");
  document.body.append(root);
  const app = createApp(
    defineComponent({
      render: () =>
        h(DataTable<Invoice>, {
          data: ROWS,
          columns: COLUMNS,
          rowKey: (row: Invoice) => row.id,
          ...props,
        }),
    })
  );
  app.mount(root);
  releases.push(() => {
    app.unmount();
    root.remove();
  });
  return root;
}

function part(name: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `[data-adapttable-part="${name}"]`
  );
}

describe("external filters", () => {
  it("shows only the drawn filter in the popover and the header funnel", async () => {
    mount({
      features: [filters(filterDefs(false), { fields: true }), headerFilters()],
    });
    await nextTick();
    part("filters-button")?.click();
    await nextTick();
    const names = [
      ...document.querySelectorAll("[data-adapttable-part='filter-label']"),
    ].map((node) => node.textContent?.trim());
    expect(names).toContain("Team");
    expect(names).not.toContain("Status");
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

  it("draws no Filters button when every filter is external", async () => {
    mount({ features: [filters(filterDefs(true))] });
    await nextTick();
    expect(part("filters-button")).toBeNull();
  });

  it("keeps the chip and the narrowed rows for an external filter read from the URL", async () => {
    const adapter = memorySearch("f_status=unpaid");
    mount({
      features: [urlState({ adapter: adapter }), filters(filterDefs(false))],
    });
    await nextTick();
    expect(document.body.textContent).toContain("100");
    expect(document.body.textContent).not.toContain("200");
    expect(part("chips")?.textContent).toMatch(/unpaid/i);
    expect(adapter.getSearch()).toContain("f_status=unpaid");
    part("chip-remove")?.click();
    await nextTick();
    expect(document.body.textContent).toContain("200");
    expect(adapter.getSearch()).not.toContain("f_status=unpaid");
  });
});

import { type FilterDef, resetDevWarnings } from "@adapttable/core/binding";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { filters } from "../features/filters";
import { urlState } from "../features/url-state";
import { TestTable } from "../internal/testTable";
import { createMemoryAdapter } from "../url/adapter";
import { views } from "../views/views";
import {
  useFilter,
  usePagination,
  useSearch,
  useSort,
  useTableLink,
  useViews,
} from "./useTableLink";

interface Invoice {
  id: string;
  customer: string;
  status: string;
  amount: number;
}

const ROWS: Invoice[] = Array.from({ length: 6 }, (_, index) => ({
  id: `r${String(index)}`,
  customer: `Customer ${String(index)}`,
  status: index % 2 === 0 ? "paid" : "unpaid",
  amount: (index + 1) * 10,
}));

const COLUMNS: ColumnDef<Invoice>[] = [
  { key: "customer", header: "Customer", accessor: (row) => row.customer },
  { key: "status", header: "Status", accessor: (row) => row.status },
  {
    key: "amount",
    header: "Amount",
    sortable: true,
    accessor: (row) => row.amount,
  },
];

const DEFS: FilterDef<Invoice>[] = [
  {
    key: "status",
    type: "select",
    label: "Status",
    external: true,
    options: [
      { value: "paid", label: "Paid" },
      { value: "unpaid", label: "Unpaid" },
    ],
  },
  { key: "amount", type: "numberRange", label: "Amount" },
];

function Page({
  adapter,
  mounted,
}: Readonly<{
  adapter: ReturnType<typeof createMemoryAdapter>;
  mounted: boolean;
}>) {
  const link = useTableLink<Invoice>();
  const status = useFilter(link, "status");
  const amount = useFilter(link, "amount");
  const sort = useSort(link);
  const search = useSearch(link, { debounceMs: 0 });
  const state = {
    ready: [status.ready, sort.ready, search.ready],
    status: status.value ?? null,
    statusOptions: status.options.map((option) => option.value),
    min: amount.range?.start ?? null,
    max: amount.range?.end ?? null,
    sort: sort.value ?? null,
    direction: sort.direction ?? null,
    sortOptions: sort.options.map((option) => option.value),
  };
  return (
    <>
      <output data-testid="state">{JSON.stringify(state)}</output>
      <button type="button" onClick={() => status.set("paid")}>
        paid
      </button>
      <button type="button" onClick={() => status.clear()}>
        any status
      </button>
      <button type="button" onClick={() => amount.range?.setStart(20)}>
        from 20
      </button>
      <button type="button" onClick={() => amount.range?.setEnd(40)}>
        to 40
      </button>
      <button type="button" onClick={() => sort.set("amount", "desc")}>
        sort
      </button>
      <button type="button" onClick={() => sort.toggleDirection()}>
        flip
      </button>
      <button type="button" onClick={() => sort.clear()}>
        unsort
      </button>
      <input
        aria-label="Search invoices"
        value={search.value}
        onChange={(event) => search.set(event.target.value)}
      />
      <button type="button" onClick={() => search.clear()}>
        clear search
      </button>
      {mounted && (
        <TestTable
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}

          forceMobile={false}
          features={[
            urlState({ adapter }),
            filters<Invoice>(DEFS),
            link.feature,
          ]}
        />
      )}
    </>
  );
}

function state(): Record<string, unknown> {
  return JSON.parse(screen.getByTestId("state").textContent ?? "{}") as Record<
    string,
    unknown
  >;
}

const rowIds = () =>
  [...document.querySelectorAll("[data-row-id]")].map((row) =>
    row.getAttribute("data-row-id")
  );

const click = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  resetDevWarnings();
});

describe("host-drawn controls through a table link", () => {
  it("reports not ready and warns instead of writing before the table mounts", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    render(<Page adapter={createMemoryAdapter()} mounted={false} />);
    expect(state()).toMatchObject({
      ready: [false, false, false],
      status: null,
      statusOptions: [],
      sortOptions: [],
    });
    click("paid");
    click("sort");
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("the linked table has not mounted")
    );
  });

  it("reads the table and writes the filter, its range ends, the sort and the search", async () => {
    const adapter = createMemoryAdapter();
    render(<Page adapter={adapter} mounted />);
    await waitFor(() =>
      expect(state()).toMatchObject({ ready: [true, true, true] })
    );
    expect(state()).toMatchObject({
      statusOptions: ["paid", "unpaid"],
      sortOptions: ["amount"],
    });

    click("paid");
    await waitFor(() => expect(state()).toMatchObject({ status: "paid" }));
    await waitFor(() => expect(adapter.getSearch()).toContain("f_status=paid"));
    expect(rowIds()).toEqual(["r0", "r2", "r4"]);

    click("from 20");
    click("to 40");
    await waitFor(() => expect(state()).toMatchObject({ min: 20, max: 40 }));
    await waitFor(() => expect(rowIds()).toEqual(["r2"]));
    click("any status");
    await waitFor(() => expect(state()).toMatchObject({ status: null }));
    await waitFor(() => expect(rowIds()).toEqual(["r1", "r2", "r3"]));

    click("sort");
    await waitFor(() =>
      expect(state()).toMatchObject({ sort: "amount", direction: "desc" })
    );
    expect(rowIds()).toEqual(["r3", "r2", "r1"]);
    click("flip");
    await waitFor(() => expect(state()).toMatchObject({ direction: "asc" }));
    click("unsort");
    await waitFor(() =>
      expect(state()).toMatchObject({ sort: null, direction: null })
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Search invoices" }), {
      target: { value: "Customer 3" },
    });
    await waitFor(() => expect(rowIds()).toEqual(["r3"]));
    expect(adapter.getSearch()).toContain("q=Customer");
    click("clear search");
    expect(
      screen.getByRole("textbox", { name: "Search invoices" })
    ).toHaveValue("");
    await waitFor(() => expect(rowIds()).toEqual(["r1", "r2", "r3"]));
  });

  it("follows a value the URL sets and keeps the control when the table unmounts", async () => {
    const adapter = createMemoryAdapter("?f_status=unpaid&sortBy=amount");
    const { rerender } = render(<Page adapter={adapter} mounted />);
    await waitFor(() =>
      expect(state()).toMatchObject({
        status: "unpaid",
        sort: "amount",
        direction: "asc",
      })
    );
    act(() => rerender(<Page adapter={adapter} mounted={false} />));
    await waitFor(() =>
      expect(state()).toMatchObject({ ready: [false, false, false] })
    );
  });
});

function PagedPage() {
  const link = useTableLink<Invoice>();
  const pagination = usePagination(link);
  return (
    <>
      <output data-testid="paging">
        {JSON.stringify({
          ready: pagination.ready,
          page: pagination.page,
          totalPages: pagination.totalPages,
          limit: pagination.limit,
          from: pagination.fromIndex,
          to: pagination.toIndex,
        })}
      </output>
      <button type="button" onClick={() => pagination.onPageChange(3)}>
        last page
      </button>
      <button type="button" onClick={() => pagination.onLimitChange(3)}>
        three a page
      </button>
      <TestTable
        data={ROWS}
        columns={COLUMNS}
        rowKey={(row) => row.id}

        forceMobile={false}
        paginationMode="paged"
        pager={false}
        defaults={{ limit: 2 }}
        features={[link.feature]}
      />
    </>
  );
}

describe("usePagination", () => {
  const paging = () =>
    JSON.parse(screen.getByTestId("paging").textContent ?? "{}") as Record<
      string,
      unknown
    >;

  it("reads the linked table's pages and moves the page and its size", async () => {
    render(<PagedPage />);
    await waitFor(() =>
      expect(paging()).toMatchObject({
        ready: true,
        page: 1,
        totalPages: 3,
        limit: 2,
        from: 1,
        to: 2,
      })
    );
    fireEvent.click(screen.getByRole("button", { name: "last page" }));
    await waitFor(() => expect(paging()).toMatchObject({ page: 3, from: 5 }));
    fireEvent.click(screen.getByRole("button", { name: "three a page" }));
    await waitFor(() =>
      expect(paging()).toMatchObject({ limit: 3, totalPages: 2 })
    );
  });
});

const MODES = views<Invoice>({
  modes: [{ key: "ledger", label: "Ledger", render: () => <p>Ledger</p> }],
});

function ViewsPage() {
  const link = useTableLink<Invoice>();
  const { ready, mode, modes, activeRowId, setMode, setActiveRow } =
    useViews(link);
  const [adapter] = useState(() => createMemoryAdapter());
  return (
    <>
      <output data-testid="views">
        {JSON.stringify({ ready, mode, row: activeRowId ?? null })}
      </output>
      {modes.map(({ key, label }) => (
        <button key={key} type="button" onClick={() => setMode(key)}>
          {label}
        </button>
      ))}
      <button type="button" onClick={() => setActiveRow("r1")}>
        second invoice
      </button>
      <TestTable
        data={ROWS}
        columns={COLUMNS}
        rowKey={(row) => row.id}

        forceMobile={false}
        features={[urlState({ adapter }), MODES, link.feature]}
      />
    </>
  );
}

describe("useViews", () => {
  const linked = () =>
    JSON.parse(screen.getByTestId("views").textContent ?? "{}") as Record<
      string,
      unknown
    >;

  it("switches the linked table's view and opens a row in it", async () => {
    render(<ViewsPage />);
    await waitFor(() =>
      expect(linked()).toMatchObject({ ready: true, row: null })
    );
    expect(rowIds()).toHaveLength(ROWS.length);
    click("Ledger");
    await waitFor(() => expect(linked()).toMatchObject({ mode: "ledger" }));
    expect(screen.getByText("Ledger", { selector: "p" })).toBeInTheDocument();
    expect(rowIds()).toHaveLength(0);
    click("second invoice");
    await waitFor(() => expect(linked()).toMatchObject({ row: "r1" }));
  });
});

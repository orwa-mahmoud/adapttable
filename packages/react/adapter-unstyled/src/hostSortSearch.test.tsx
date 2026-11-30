import { createMemoryAdapter } from "@adapttable/react";
import { useSearch, useSort, useTableLink } from "@adapttable/react/features";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DataTable } from "./DataTable";

interface Invoice {
  id: string;
  customer: string;
  date: string;
  amount: number;
}

const ROWS: Invoice[] = [
  { id: "1", customer: "Ada", date: "2024-01-10", amount: 30 },
  { id: "2", customer: "Grace", date: "2024-03-02", amount: 10 },
  { id: "3", customer: "Linus", date: "2024-02-20", amount: 20 },
];

const COLUMNS = [
  { key: "customer", header: "Customer" },
  { key: "date", header: "Date", sortable: true },
  { key: "amount", header: "Amount", sortable: true },
];

function rowIds(): string[] {
  return [...document.querySelectorAll("[data-row-id]")].map(
    (row) => row.getAttribute("data-row-id") ?? ""
  );
}

afterEach(() => {
  cleanup();
});

function SortPage({
  adapter,
}: {
  adapter: ReturnType<typeof createMemoryAdapter>;
}) {
  const link = useTableLink<Invoice>();
  const sort = useSort(link);
  return (
    <>
      <select
        aria-label="Host sort"
        value={sort.value ?? ""}
        onChange={(event) => sort.set(event.target.value || undefined)}
      >
        <option value="">None</option>
        {sort.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <output data-testid="direction">{sort.direction ?? ""}</output>
      <button type="button" onClick={() => sort.set("date", "desc")}>
        newest
      </button>
      <button type="button" onClick={sort.toggleDirection}>
        flip
      </button>
      <DataTable
        data={ROWS}
        columns={COLUMNS}
        rowKey={(row) => row.id}
        urlAdapter={adapter}
        features={[link.feature]}
      />
    </>
  );
}

describe("a host-drawn sort control", () => {
  it("offers the sortable columns and sorts newest first", async () => {
    const adapter = createMemoryAdapter();
    render(<SortPage adapter={adapter} />);
    await waitFor(() => expect(rowIds()).toEqual(["1", "2", "3"]));
    const select = screen.getByLabelText<HTMLSelectElement>("Host sort");
    expect([...select.options].map((option) => option.value)).toEqual([
      "",
      "date",
      "amount",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "newest" }));
    await waitFor(() => expect(rowIds()).toEqual(["2", "3", "1"]));
    expect(adapter.getSearch()).toContain("sortBy=date");
    expect(adapter.getSearch()).toContain("sortDir=desc");
    expect(select.value).toBe("date");
    expect(screen.getByTestId("direction").textContent).toBe("desc");
    fireEvent.click(screen.getByRole("button", { name: "flip" }));
    await waitFor(() => expect(rowIds()).toEqual(["1", "3", "2"]));
  });

  it("follows a header click and a URL change", async () => {
    const adapter = createMemoryAdapter();
    render(<SortPage adapter={adapter} />);
    await waitFor(() => expect(rowIds()).toHaveLength(3));
    const amountHeader = screen.getByRole("columnheader", { name: /Amount/ });
    fireEvent.click(
      amountHeader.querySelector("[data-adapttable-part='sort-button']")!
    );
    const select = screen.getByLabelText<HTMLSelectElement>("Host sort");
    await waitFor(() => expect(select.value).toBe("amount"));
    expect(screen.getByTestId("direction").textContent).toBe("asc");
    act(() => adapter.setSearch("sortBy=date&sortDir=desc"));
    await waitFor(() => expect(select.value).toBe("date"));
    expect(screen.getByTestId("direction").textContent).toBe("desc");
  });
});

describe("a host-drawn search box", () => {
  function SearchPage({
    adapter,
  }: {
    adapter: ReturnType<typeof createMemoryAdapter>;
  }) {
    const link = useTableLink<Invoice>();
    const search = useSearch(link, { debounceMs: 20 });
    return (
      <>
        <input
          aria-label="Host search"
          value={search.value}
          onChange={(event) => search.set(event.target.value)}
        />
        <button type="button" onClick={search.clear}>
          clear
        </button>
        <DataTable
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlAdapter={adapter}
          searchable={false}
          features={[link.feature]}
        />
      </>
    );
  }

  it("narrows the rows after the debounce, writes q and follows the URL", async () => {
    const adapter = createMemoryAdapter();
    render(<SearchPage adapter={adapter} />);
    await waitFor(() => expect(rowIds()).toHaveLength(3));
    expect(
      document.querySelector("[data-adapttable-part='search']")
    ).toBeNull();
    const input = screen.getByLabelText<HTMLInputElement>("Host search");
    fireEvent.change(input, { target: { value: "gra" } });
    expect(input.value).toBe("gra");
    expect(rowIds()).toHaveLength(3);
    await waitFor(() => expect(rowIds()).toEqual(["2"]));
    expect(adapter.getSearch()).toContain("q=gra");
    act(() => adapter.setSearch("q=lin"));
    await waitFor(() => expect(input.value).toBe("lin"));
    expect(rowIds()).toEqual(["3"]);
    fireEvent.click(screen.getByRole("button", { name: "clear" }));
    await waitFor(() => expect(rowIds()).toHaveLength(3));
    expect(input.value).toBe("");
    expect(adapter.getSearch()).not.toContain("q=");
  });

  it("clears a term that is still waiting on the debounce", async () => {
    const adapter = createMemoryAdapter();
    render(<SearchPage adapter={adapter} />);
    await waitFor(() => expect(rowIds()).toHaveLength(3));
    const input = screen.getByLabelText<HTMLInputElement>("Host search");
    fireEvent.change(input, { target: { value: "ada" } });
    fireEvent.click(screen.getByRole("button", { name: "clear" }));
    expect(input.value).toBe("");
    await new Promise((done) => setTimeout(done, 60));
    expect(rowIds()).toHaveLength(3);
    expect(adapter.getSearch()).not.toContain("q=");
  });
});

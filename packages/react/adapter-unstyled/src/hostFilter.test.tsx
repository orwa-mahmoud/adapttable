import { createMemoryAdapter } from "@adapttable/react";
import { useFilter, useTableLink } from "@adapttable/react/features";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataTable } from "./DataTable";
import { filters } from "./filters";
import { urlState } from "./url-state";

interface Invoice {
  id: string;
  status: string;
  hiredAt: string;
  budget: number;
}

const ROWS: Invoice[] = [
  { id: "1", status: "unpaid", hiredAt: "2024-02-01", budget: 10 },
  { id: "2", status: "paid", hiredAt: "2024-01-01", budget: 40 },
];

const COLUMNS = [
  { key: "status", header: "Status", accessor: (row: Invoice) => row.status },
  {
    key: "hiredAt",
    header: "Hired",
    accessor: (row: Invoice) => row.hiredAt,
  },
  { key: "budget", header: "Budget", accessor: (row: Invoice) => row.budget },
];

const STATUS = {
  key: "status",
  type: "select" as const,
  label: "Status",
  external: true,
  options: [
    { value: "unpaid", label: "Unpaid" },
    { value: "paid", label: "Paid" },
  ],
};

function rowIds(): string[] {
  return [...document.querySelectorAll("[data-row-id]")].map(
    (row) => row.getAttribute("data-row-id") ?? ""
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("a host-drawn filter", () => {
  it("narrows the rows, writes the URL and shows the chip", async () => {
    const adapter = createMemoryAdapter();
    function Page() {
      const link = useTableLink<Invoice>();
      const status = useFilter(link, "status");
      return (
        <>
          <select
            aria-label="Status"
            value={typeof status.value === "string" ? status.value : ""}
            onChange={(event) => status.set(event.target.value)}
          >
            <option value="">Any</option>
            {status.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <DataTable
            data={ROWS}
            columns={COLUMNS}
            rowKey={(row) => row.id}

            features={[
              urlState({ adapter }),
              filters<Invoice>([STATUS]),
              link.feature,
            ]}
          />
        </>
      );
    }
    render(<Page />);
    await waitFor(() => expect(rowIds()).toEqual(["1", "2"]));
    fireEvent.change(document.querySelector("select")!, {
      target: { value: "unpaid" },
    });
    await waitFor(() => expect(rowIds()).toEqual(["1"]));
    expect(adapter.getSearch()).toContain("f_status=unpaid");
    expect(
      document.querySelector("[data-adapttable-part='chips']")?.textContent
    ).toContain("Unpaid");
    fireEvent.click(
      document.querySelector("[data-adapttable-part='chip-remove']")!
    );
    await waitFor(() => expect(rowIds()).toEqual(["1", "2"]));
    expect(document.querySelector("select")!.value).toBe("");
  });

  it("binds under Strict Mode, which mounts the table twice", async () => {
    function Page() {
      const link = useTableLink<Invoice>();
      const status = useFilter(link, "status");
      return (
        <>
          <button type="button" onClick={() => status.set("paid")}>
            paid
          </button>
          <DataTable
            data={ROWS}
            columns={COLUMNS}
            rowKey={(row) => row.id}

            features={[filters<Invoice>([STATUS]), link.feature]}
          />
        </>
      );
    }
    render(
      <StrictMode>
        <Page />
      </StrictMode>
    );
    await waitFor(() => expect(rowIds()).toEqual(["1", "2"]));
    fireEvent.click(document.querySelector("button")!);
    await waitFor(() => expect(rowIds()).toEqual(["2"]));
  });

  it("loads async options once", async () => {
    let calls = 0;
    let resolveList = (_options: { value: string; label: string }[]): void => {
      throw new Error("the option loader has not started");
    };
    const pending = new Promise<{ value: string; label: string }[]>((done) => {
      resolveList = done;
    });
    const loadOptions = () => {
      calls += 1;
      return pending;
    };
    const feature = filters<Invoice>([{ ...STATUS, options: loadOptions }]);
    function Page() {
      const link = useTableLink<Invoice>();
      const status = useFilter(link, "status");
      return (
        <>
          <output>
            {status.loadingOptions
              ? "loading"
              : status.options.map((option) => option.value).join(",")}
          </output>
          <DataTable
            data={ROWS}
            columns={COLUMNS}
            rowKey={(row) => row.id}

            features={[feature, link.feature]}
          />
        </>
      );
    }
    render(<Page />);
    await waitFor(() =>
      expect(document.querySelector("output")?.textContent).toBe("loading")
    );
    expect(calls).toBe(1);
    resolveList([{ value: "unpaid", label: "Unpaid" }]);
    await waitFor(() =>
      expect(document.querySelector("output")?.textContent).toBe("unpaid")
    );
    expect(calls).toBe(1);
  });

  it("sets the two ends of a date range independently", async () => {
    const adapter = createMemoryAdapter();
    function Page() {
      const link = useTableLink<Invoice>();
      const hired = useFilter(link, "hiredAt");
      return (
        <>
          <button
            type="button"
            onClick={() => hired.range?.setStart("2024-01-15")}
          >
            start
          </button>
          <button
            type="button"
            onClick={() => hired.range?.setEnd("2024-03-01")}
          >
            end
          </button>
          <button
            type="button"
            onClick={() => hired.range?.setStart(undefined)}
          >
            clear-start
          </button>
          <DataTable
            data={ROWS}
            columns={COLUMNS}
            rowKey={(row) => row.id}

            features={[
              urlState({ adapter }),
              filters<Invoice>([
                {
                  key: "hiredAt",
                  type: "dateRange",
                  label: "Hired",
                  external: true,
                },
              ]),
              link.feature,
            ]}
          />
        </>
      );
    }
    render(<Page />);
    fireEvent.click(document.querySelectorAll("button")[0]!);
    fireEvent.click(document.querySelectorAll("button")[1]!);
    await waitFor(() => {
      expect(adapter.getSearch()).toContain("f_hiredAtFrom=2024-01-15");
      expect(adapter.getSearch()).toContain("f_hiredAtTo=2024-03-01");
    });
    fireEvent.click(document.querySelectorAll("button")[2]!);
    await waitFor(() =>
      expect(adapter.getSearch()).not.toContain("f_hiredAtFrom=")
    );
    expect(adapter.getSearch()).toContain("f_hiredAtTo=2024-03-01");
  });

  it("warns and changes nothing before the table is composed or for an unknown key", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    function Bare() {
      const link = useTableLink<Invoice>();
      const status = useFilter(link, "status");
      return (
        <button type="button" onClick={() => status.set("unpaid")}>
          early
        </button>
      );
    }
    const bare = render(<Bare />);
    fireEvent.click(document.querySelector("button")!);
    expect(
      warn.mock.calls.some((call) =>
        String(call[0]).includes("has not mounted")
      )
    ).toBe(true);
    bare.unmount();

    function Page() {
      const link = useTableLink<Invoice>();
      const missing = useFilter(link, "nope");
      return (
        <>
          <button type="button" onClick={() => missing.set("x")}>
            missing
          </button>
          <DataTable
            data={ROWS}
            columns={COLUMNS}
            rowKey={(row) => row.id}

            features={[filters<Invoice>([STATUS]), link.feature]}
          />
        </>
      );
    }
    render(<Page />);
    await waitFor(() => expect(rowIds()).toEqual(["1", "2"]));
    fireEvent.click(document.querySelector("button")!);
    expect(rowIds()).toEqual(["1", "2"]);
    expect(
      warn.mock.calls.some((call) => String(call[0]).includes("nope"))
    ).toBe(true);
  });

  it("refuses to compose one link into two tables", () => {
    function Page() {
      const link = useTableLink<Invoice>();
      const table = {
        data: ROWS,
        columns: COLUMNS,
        rowKey: (row: Invoice) => row.id,
        urlSync: false as const,
        features: [link.feature],
      };
      return (
        <>
          <DataTable {...table} />
          <DataTable {...table} />
        </>
      );
    }
    expect(() => render(<Page />)).toThrow(
      "tableLink: this link is already composed into another table"
    );
  });
});

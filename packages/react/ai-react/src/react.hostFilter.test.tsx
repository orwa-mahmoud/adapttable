/**
 * Host-drawn controls follow the assistant: when the agent sets an external
 * filter, the sort or the search, the control bound through the table link
 * shows the new value.
 */
import type { AgentSession } from "@adapttable/ai";
import {
  useFilter,
  useSearch,
  useSort,
  useTableLink,
} from "@adapttable/react/features";
import { DataTable } from "@adapttable/unstyled";
import { filters } from "@adapttable/unstyled/filters";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { tableAgent } from "./react";

interface Invoice {
  id: string;
  status: string;
}

const ROWS: Invoice[] = [
  { id: "1", status: "unpaid" },
  { id: "2", status: "paid" },
];

afterEach(() => {
  cleanup();
});

describe("a host-drawn filter and the assistant", () => {
  it("shows the value the assistant set", async () => {
    let session: AgentSession | undefined;
    const agent = tableAgent({
      tableId: "invoices",
      writePolicy: "allow",
      approval: "never",
      bridge: {
        attach: (next) => {
          session = next;
        },
      },
    });
    const statusFilters = filters<Invoice>([
      {
        key: "status",
        type: "select",
        label: "Status",
        external: true,
        options: [
          { value: "unpaid", label: "Unpaid" },
          { value: "paid", label: "Paid" },
        ],
      },
    ]);
    function Page() {
      const link = useTableLink<Invoice>();
      const status = useFilter(link, "status");
      return (
        <>
          <output>{String(status.value ?? "")}</output>
          <DataTable<Invoice>
            data={ROWS}
            columns={[{ key: "status", header: "Status" }]}
            rowKey={(row) => row.id}
            urlSync={false}
            features={[statusFilters, agent, link.feature]}
          />
        </>
      );
    }
    render(<Page />);
    await waitFor(() => expect(session).toBeDefined());
    const live = session;
    if (!live) throw new Error("the table never attached a session");
    expect(document.querySelector("output")?.textContent).toBe("");

    await act(async () => {
      const result = await live.execute(
        "view.setFilters",
        { filters: { status: "unpaid" } },
        live.manifest().viewRevision,
        "t1"
      );
      expect(result.ok).toBe(true);
    });

    await waitFor(() =>
      expect(document.querySelector("output")?.textContent).toBe("unpaid")
    );
    expect(document.querySelectorAll("[data-row-id]")).toHaveLength(1);
  });

  it("shows the sort and the search the assistant set", async () => {
    let session: AgentSession | undefined;
    const agent = tableAgent({
      tableId: "invoices",
      writePolicy: "allow",
      approval: "never",
      columns: { status: { type: "string", sortable: true } },
      bridge: {
        attach: (next) => {
          session = next;
        },
      },
    });
    function Page() {
      const link = useTableLink<Invoice>();
      const sort = useSort(link);
      const search = useSearch(link);
      return (
        <>
          <output data-sort="">{`${sort.value ?? ""} ${sort.direction ?? ""}`}</output>
          <input
            aria-label="Host search"
            value={search.value}
            onChange={(event) => search.set(event.target.value)}
          />
          <DataTable<Invoice>
            data={ROWS}
            columns={[{ key: "status", header: "Status", sortable: true }]}
            rowKey={(row) => row.id}
            urlSync={false}
            searchable={false}
            features={[agent, link.feature]}
          />
        </>
      );
    }
    render(<Page />);
    await waitFor(() => expect(session).toBeDefined());
    const live = session;
    if (!live) throw new Error("the table never attached a session");

    await act(async () => {
      const sorted = await live.execute(
        "view.setSortLevels",
        { key: "status", dir: "desc" },
        live.manifest().viewRevision,
        "sort-1"
      );
      expect(sorted.ok).toBe(true);
    });
    await waitFor(() =>
      expect(document.querySelector("output[data-sort]")?.textContent).toBe(
        "status desc"
      )
    );

    await act(async () => {
      const searched = await live.execute(
        "view.setSearch",
        { search: "paid" },
        live.manifest().viewRevision,
        "search-1"
      );
      expect(searched.ok).toBe(true);
    });
    await waitFor(() =>
      expect(
        document.querySelector<HTMLInputElement>(
          "input[aria-label='Host search']"
        )?.value
      ).toBe("paid")
    );
  });
});

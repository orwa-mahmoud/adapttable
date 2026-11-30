/**
 * A host-drawn filter control follows the assistant: when the agent sets an
 * external filter, the control bound through the table link shows the value.
 */
import type { AgentSession } from "@adapttable/ai";
import { useFilter, useTableLink } from "@adapttable/react/features";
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
});

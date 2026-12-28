import {
  buildFilterRuntime,
  createMemoryAdapter,
  defaultFilterRegistry,
} from "@adapttable/core";
import {
  createTableViewStore,
  type TableRuntimeView,
} from "@adapttable/core/binding";
import { createTableEngine } from "@adapttable/core/engine";
import { describe, expect, it } from "vitest";

import { agentFiltersFromDefs } from "./filterCatalog";
import { createAgentSession } from "./session";
import { applyLiveFilters } from "./tableAgentApply";
import type { AgentObservation } from "./types";

interface Invoice {
  id: string;
  status: string;
}

const ROWS: Invoice[] = [
  { id: "1", status: "unpaid" },
  { id: "2", status: "paid" },
];

const DEFS = [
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
];

function observation(): AgentObservation {
  return {
    tableId: "invoices",
    viewRevision: 1,
    featureIds: ["filters"],
    columns: [
      {
        id: "status",
        label: "Status",
        type: "string",
        readable: true,
        writable: false,
        sortable: true,
      },
    ],
    source: {
      fullDataset: true,
      grouping: false,
      selectAcrossPages: false,
      exportScope: "page",
      totalCount: "loaded",
    },
    writePolicy: "allow",
    hasPagination: false,
    hasSearch: false,
    hasSort: false,
    hasFilters: true,
    hasExport: false,
    hasEdit: false,
    hasReorder: false,
    page: 1,
    limit: 10,
    search: "",
    pageMax: 50,
    rowAddressScope: "visible",
  };
}

describe("an external filter through the assistant", () => {
  it("narrows the rows and writes f_status when view.setFilters runs", async () => {
    const runtime = buildFilterRuntime(DEFS, defaultFilterRegistry);
    const engine = createTableEngine<Invoice>({
      data: ROWS,
      columns: [{ key: "status", header: "Status" }],
      rowKey: (row) => row.id,
      filterFn: runtime.filterFn,
    });
    const adapter = createMemoryAdapter();
    const store = createTableViewStore({ adapter });
    const session = createAgentSession({
      observe: observation,
      apply: {
        setFilters(filters: unknown) {
          const applied = applyLiveFilters(
            {
              setExtras(extra: Record<string, unknown>) {
                store.setExtras(extra as Parameters<typeof store.setExtras>[0]);
                engine.dispatch({
                  type: "setFilters",
                  filters: store.getSnapshot().extra,
                });
              },
              clearExtras() {
                store.clearExtras();
                engine.dispatch({ type: "setFilters", filters: {} });
              },
            } as NonNullable<TableRuntimeView["query"]>,
            filters
          );
          if (!applied) throw new Error("setFilters is not wired");
        },
      },
    });

    expect(
      agentFiltersFromDefs(DEFS, defaultFilterRegistry)?.map((f) => f.key)
    ).toEqual(["status"]);

    const result = await session.execute(
      "view.setFilters",
      { filters: { status: "unpaid" } },
      1,
      "t1"
    );

    expect(result.ok).toBe(true);
    expect(engine.rows("full").map((row) => row.id)).toEqual(["1"]);
    expect(adapter.getSearch()).toContain("f_status=unpaid");
    engine.dispose();
  });

  it("replaces the filters in force, dropping the ones it does not name", () => {
    const store = createTableViewStore({ adapter: createMemoryAdapter() });
    const query = () =>
      ({
        extra: store.getSnapshot().extra,
        setExtras(extra: Record<string, unknown>) {
          store.setExtras(extra as Parameters<typeof store.setExtras>[0]);
        },
      }) as NonNullable<TableRuntimeView["query"]>;
    applyLiveFilters(query(), { status: "unpaid", city: "Rome" });
    expect(store.getSnapshot().extra).toEqual({
      status: "unpaid",
      city: "Rome",
    });
    applyLiveFilters(query(), { city: "Oslo" });
    expect(store.getSnapshot().extra).toEqual({ city: "Oslo" });
  });
});

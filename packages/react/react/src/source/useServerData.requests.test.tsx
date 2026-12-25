/**
 * What the server tier promises about requests.
 *
 * Every guarantee below already holds — the value-keyed emit is the
 * deduplication mechanism. These tests exist because nothing pinned them, and
 * a guarantee nobody tests is one a refactor can quietly withdraw. The docs
 * state the same four promises; if one of these fails, the docs became wrong.
 */
import {
  defaultFilterRegistry,
  serverFilterKeys,
  type TableSource,
} from "@adapttable/core";
import { act, render, waitFor } from "@testing-library/react";
import { Activity } from "react";
import { describe, expect, it } from "vitest";

import { createMemoryAdapter } from "../url/adapter";
import { type TableQuery, useServerData } from "./useServerData";

interface Row {
  id: string;
}

/** Mount the server tier, recording every emitted query and every abort. */
function mount() {
  const queries: TableQuery[] = [];
  const abortedSearches: (string | undefined)[] = [];
  let source!: TableSource<Row>;
  const adapter = createMemoryAdapter("");

  function Harness() {
    source = useServerData<Row>({
      rows: [],
      total: 0,
      urlAdapter: adapter,
      forceMobile: false,
      onQueryChange: (query, { signal }) => {
        queries.push(query);
        signal.addEventListener("abort", () =>
          abortedSearches.push(query.search)
        );
      },
    });
    return null;
  }

  render(<Harness />);
  return {
    queries,
    abortedSearches,
    get source() {
      return source;
    },
  };
}

describe("server-tier request guarantees", () => {
  it.each([false, true])(
    "restores lists, numeric bounds, and facets on the first request (overrides %s)",
    async (override) => {
      const queries: TableQuery[] = [];
      const adapter = createMemoryAdapter(
        "f_status=open,closed&f_owner=ada,bea&f_budgetMin=12&f_budgetMax=80"
      );
      const filterTypes = override
        ? [
            { ...defaultFilterRegistry.get("select")!, type: "checklist" },
            { ...defaultFilterRegistry.get("checklist")!, type: "multiSelect" },
          ]
        : undefined;
      const keys = serverFilterKeys<Row>({
        columns: [
          { key: "status", filter: "checklist" },
          { key: "owner", filter: "multiSelect" },
          { key: "budget", filter: "numberRange" },
        ],
        filterTypes,
      });

      function Harness() {
        useServerData<Row>({
          ...keys,
          rows: [],
          total: 0,
          urlAdapter: adapter,
          supports: { facets: true },
          onQueryChange: (query) => {
            queries.push(query);
          },
        });
        return null;
      }

      render(<Harness />);
      await waitFor(() => expect(queries).toHaveLength(1));
      expect(queries[0]).toMatchObject({
        filters: {
          status: override ? "open,closed" : ["open", "closed"],
          owner: ["ada", "bea"],
          budgetMin: 12,
          budgetMax: 80,
        },
        facets: [override ? "owner" : "status"],
      });
    }
  );

  it("sends nested grouping and session aggregate overrides as one query", async () => {
    const queries: TableQuery[] = [];
    const adapter = createMemoryAdapter(
      "groupBy=team%2Cstatus&groupAgg=budget%3Aavg%2Cperson%3Anone"
    );
    function Harness() {
      useServerData<Row>({
        rows: [],
        total: 0,
        urlAdapter: adapter,
        forceMobile: false,
        supports: { grouping: true, aggregates: true },
        aggregates: [
          { key: "budget", fn: "sum" },
          { key: "person", fn: "count" },
        ],
        onQueryChange: (query) => {
          queries.push(query);
        },
      });
      return null;
    }
    render(<Harness />);
    await waitFor(() => expect(queries).toHaveLength(1));
    expect(queries[0]?.groupBy).toEqual(["team", "status"]);
    expect(queries[0]?.aggregates).toEqual([{ key: "budget", fn: "avg" }]);
  });

  it("validates URL-restored aggregates against columns on the first request", async () => {
    const queries: TableQuery[] = [];
    const adapter = createMemoryAdapter(
      "groupAgg=budget%3Aavg%2Cscore%3Amedian"
    );
    function Harness() {
      useServerData<{ id: string }>({
        rows: [],
        total: 0,
        urlAdapter: adapter,
        forceMobile: false,
        supports: { grouping: true, aggregates: true },
        aggregates: [{ key: "budget", fn: "sum" }],
        columns: [
          { key: "budget", aggregatable: { operations: ["sum"] } },
          {
            key: "score",
            aggregatable: {
              operations: [{ id: "median", label: "Median" }],
            },
          },
        ],
        onQueryChange: (query) => {
          queries.push(query);
        },
      });
      return null;
    }
    render(<Harness />);
    await waitFor(() => expect(queries).toHaveLength(1));
    // Average is no longer offered; Median is not listed by the server.
    expect(queries[0]?.aggregates).toEqual([{ key: "budget", fn: "sum" }]);
  });

  it("requests a column default on the first emit, without reader state", async () => {
    const queries: TableQuery[] = [];
    function Harness() {
      useServerData<{ id: string }>({
        rows: [],
        total: 0,
        urlAdapter: createMemoryAdapter(""),
        forceMobile: false,
        supports: { grouping: true, aggregates: true },
        columns: [
          {
            key: "budget",
            aggregatable: { default: "sum", operations: ["sum", "avg"] },
          },
        ],
        onQueryChange: (query) => {
          queries.push(query);
        },
      });
      return null;
    }
    render(<Harness />);
    await waitFor(() => expect(queries).toHaveLength(1));
    expect(queries[0]?.aggregates).toEqual([{ key: "budget", fn: "sum" }]);
  });

  it("does not send reader aggregates when the source groups but cannot aggregate", async () => {
    const queries: TableQuery[] = [];
    function Harness() {
      useServerData<{ id: string }>({
        rows: [],
        total: 0,
        urlAdapter: createMemoryAdapter("groupAgg=budget%3Aavg"),
        forceMobile: false,
        supports: { grouping: true },
        columns: [
          { key: "budget", aggregatable: { operations: ["sum", "avg"] } },
        ],
        onQueryChange: (query) => {
          queries.push(query);
        },
      });
      return null;
    }
    render(<Harness />);
    await waitFor(() => expect(queries).toHaveLength(1));
    expect(queries[0]?.aggregates).toBeUndefined();
    expect(queries[0]).not.toHaveProperty("aggregates");
  });

  it("emits once for a query, however many times the same value is set", async () => {
    const t = mount();
    await waitFor(() => expect(t.queries).toHaveLength(1));

    act(() => {
      t.source.setSearch("widgets");
      t.source.setSearch("widgets");
      t.source.setSearch("widgets");
    });
    await waitFor(() => expect(t.queries.at(-1)?.search).toBe("widgets"));

    // One request for one query — the repeats collapse into it.
    expect(t.queries).toHaveLength(2);
  });

  it("does not re-request when a render changes nothing", async () => {
    const t = mount();
    await waitFor(() => expect(t.queries).toHaveLength(1));

    // Setting the value it already holds is not a change.
    act(() => t.source.setSearch(""));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(t.queries).toHaveLength(1);
  });

  it("aborts the superseded request when the query really changes", async () => {
    const t = mount();
    await waitFor(() => expect(t.queries).toHaveLength(1));

    act(() => t.source.setSearch("a"));
    await waitFor(() => expect(t.queries).toHaveLength(2));
    act(() => t.source.setSearch("ab"));
    await waitFor(() => expect(t.queries).toHaveLength(3));

    // Each superseded query's signal fired, so a forwarded fetch dies at the
    // source and out-of-order responses cannot land.
    expect(t.abortedSearches).toEqual(["", "a"]);
  });

  it("re-requests a value the user returns to, because its request was aborted", async () => {
    const t = mount();
    await waitFor(() => expect(t.queries).toHaveLength(1));

    act(() => t.source.setSearch("a"));
    await waitFor(() => expect(t.queries).toHaveLength(2));
    act(() => t.source.setSearch("ab"));
    await waitFor(() => expect(t.queries).toHaveLength(3));
    act(() => t.source.setSearch("a"));
    await waitFor(() => expect(t.queries).toHaveLength(4));

    // Collapsing this one would leave the table with no request in flight and
    // no rows to show: the first "a" was aborted the moment "ab" superseded it.
    expect(t.queries.map((q) => q.search)).toEqual(["", "a", "ab", "a"]);
  });

  it("refetches on demand even though the query is unchanged", async () => {
    const t = mount();
    await waitFor(() => expect(t.queries).toHaveLength(1));

    const { refetch } = t.source;
    if (!refetch) throw new Error("the server tier should expose refetch");
    act(() => refetch());

    // The one deliberate exception: `refetch` asks for fresh data, so it is
    // never treated as a duplicate.
    await waitFor(() => expect(t.queries).toHaveLength(2));
    expect(t.queries[1]?.search).toBe("");
  });

  it("starts the list again when a later page turns into load-more", async () => {
    const queries: TableQuery[] = [];
    const adapter = createMemoryAdapter("page=3");
    const rows: Row[] = [];
    const onQueryChange = (query: TableQuery) => {
      queries.push(query);
    };
    function Harness({ phone }: { readonly phone: boolean }) {
      useServerData<Row>({
        rows,
        total: 90,
        urlAdapter: adapter,
        forceMobile: phone,
        onQueryChange,
      });
      return null;
    }
    const { rerender } = render(<Harness phone={false} />);
    await waitFor(() => expect(queries).toHaveLength(1));
    expect(queries[0]?.page).toBe(3);

    // A list that loads more has no way back to the pages before this one.
    rerender(<Harness phone />);
    await waitFor(() => expect(queries.at(-1)?.page).toBe(1));
    expect(queries).toHaveLength(2);
  });

  it("asks again for what was in flight when a hidden table is shown", async () => {
    const signals: AbortSignal[] = [];
    const adapter = createMemoryAdapter("");
    const rows: Row[] = [];
    const onQueryChange = (_: TableQuery, info: { signal: AbortSignal }) => {
      signals.push(info.signal);
    };
    function Harness() {
      useServerData<Row>({
        rows,
        total: 0,
        loading: true,
        urlAdapter: adapter,
        forceMobile: false,
        onQueryChange,
      });
      return null;
    }
    const page = (mode: "visible" | "hidden") => (
      <Activity mode={mode}>
        <Harness />
      </Activity>
    );
    const { rerender } = render(page("visible"));
    await waitFor(() => expect(signals).toHaveLength(1));

    rerender(page("hidden"));
    expect(signals[0]!.aborted).toBe(true);
    rerender(page("visible"));
    await waitFor(() => expect(signals).toHaveLength(2));
    expect(signals[1]!.aborted).toBe(false);
  });
});

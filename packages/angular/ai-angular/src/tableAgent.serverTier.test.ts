/**
 * The agent binding against a table whose rows live on a server.
 *
 * A frontend table publishes a neutral engine and the binding reads
 * everything through it. A server-tier table has no engine — `tableEngine` is
 * the frontend tier's — so every capability falls back to the runtime view
 * the chrome publishes. That fallback is the whole binding for anyone on
 * `useQuerySource`, and it is a separate code path from the engine one.
 */
import type {
  AgentSession,
  ExecuteResult,
  RowProvenanceEnvelope,
  RowWindow,
} from "@adapttable/ai";
import { type TableRuntimeView } from "@adapttable/angular";
import { describe, expect, it, vi } from "vitest";

import { TABLE_AGENT_STATE } from "./tableAgent";
import {
  mountRuntime,
  testAgent as tableAgent,
  waitFor,
} from "./tableAgent.test-utils";

/** The window inside the provenance envelope a read returns. */
function windowOf(result: { readonly result?: unknown }): RowWindow {
  return (result.result as RowProvenanceEnvelope).rows;
}

interface Row {
  id: string;
  name: string;
  team: string;
}

const ROWS: Row[] = [
  { id: "1", name: "Ada", team: "Core" },
  { id: "2", name: "Zoe", team: "Docs" },
  { id: "3", name: "Ravi", team: "Docs" },
];

/** Publishes a runtime view with NO `neutralTable` — the server-tier shape. */

const QUERY: NonNullable<TableRuntimeView<Row>["query"]> = {
  page: 1,
  limit: 10,
  search: "",
  setPage: () => undefined,
  setLimit: () => undefined,
  setSearch: () => undefined,
  setSortLevels: () => undefined,
};

interface ViewOverrides {
  readonly visibleRows?: readonly Row[];
  readonly editing?: NonNullable<TableRuntimeView<Row>["editing"]>;
  readonly selection?: NonNullable<TableRuntimeView<Row>["selection"]>;
  readonly groupingState?: NonNullable<TableRuntimeView<Row>["groupingState"]>;
  readonly query?: NonNullable<TableRuntimeView<Row>["query"]>;
}

function serverView(overrides: ViewOverrides = {}): TableRuntimeView<Row> {
  return {
    rows: ROWS,
    getRowId: (row) => row.id,
    rowLabel: (row) => row.name,
    ...overrides,
  };
}

type AgentOptions = Parameters<typeof tableAgent>[0];

async function mount(
  view: TableRuntimeView<Row>,
  options: Partial<AgentOptions> = {},
  extraFeatureIds: readonly string[] = []
): Promise<AgentSession> {
  let settle: ((s: AgentSession) => void) | undefined;
  const ready = new Promise<AgentSession>((resolve) => {
    settle = resolve;
  });
  const props = {
    features: [
      tableAgent({
        approval: "never",
        columns: {
          name: { type: "string", writable: true },
          team: { type: "string" },
        },
        ...options,
        tableId: options.tableId ?? "server",
      }),
      ...extraFeatureIds.map((id) => ({ id })),
    ],
  };
  mountRuntime({
    ...props,
    view: view,
    onState: (state) => {
      const session = state.get(TABLE_AGENT_STATE)();
      if (session)
        ((s: AgentSession) => {
          settle?.(s);
        })(session);
    },
  });
  const session = await ready;
  await waitFor(() => {
    expect(session.catalog().length).toBeGreaterThan(0);
  });
  return session;
}

const run = (
  session: AgentSession,
  key: string,
  args: unknown,
  idempotencyKey: string
): Promise<ExecuteResult> =>
  session.execute(key, args, session.manifest().viewRevision, idempotencyKey);

describe("agent binding without an engine — reading", () => {
  it("reads a window of rows out of the published view", async () => {
    const session = await mount(serverView());
    const result = await run(
      session,
      "rows.read",
      { offset: 1, limit: 2 },
      "r1"
    );

    expect(result.ok).toBe(true);
    // A read comes back inside its provenance envelope, on every path.
    expect(result.result).toMatchObject({
      source: "table-rows",
      untrusted: true,
      rows: {
        rows: [
          { rowKey: "2", cells: { name: "Zoe", team: "Docs" } },
          { rowKey: "3", cells: { name: "Ravi", team: "Docs" } },
        ],
        offset: 1,
        limit: 2,
      },
    });
  });

  it("reads the rendered rows for the visible scope and the whole page for page", async () => {
    const session = await mount(
      serverView({ visibleRows: [ROWS[1]!, ROWS[2]!] })
    );

    const visible = await run(
      session,
      "rows.read",
      { offset: 0, limit: 10, scope: "visible" },
      "r-visible"
    );
    const all = await run(
      session,
      "rows.read",
      { offset: 0, limit: 10, scope: "page" },
      "r-all"
    );

    expect(windowOf(visible).rows.map((r) => r.rowKey)).toEqual(["2", "3"]);
    expect(windowOf(all).rows.map((r) => r.rowKey)).toEqual(["1", "2", "3"]);
  });

  it("never returns more rows than readMax, whatever was asked for", async () => {
    const session = await mount(serverView(), { readMax: 2 });
    const result = await run(
      session,
      "rows.read",
      { offset: 0, limit: 50 },
      "r-max"
    );

    expect(windowOf(result).rows).toHaveLength(2);
    expect(result.result).toMatchObject({ rows: { limit: 2 } });
  });

  it("names a column the agent may not read as redacted rather than sending it", async () => {
    const session = await mount(serverView(), {
      columns: {
        name: { type: "string" },
        team: { type: "string", readable: false },
      },
    });
    const result = await run(
      session,
      "rows.read",
      { offset: 0, limit: 1 },
      "r-red"
    );

    const window = windowOf(result);
    expect(window.rows[0]?.cells).toEqual({ name: "Ada" });
    expect(window.redacted).toContain("team");
  });

  it("answers a replayed read from the record rather than reading again", async () => {
    const session = await mount(serverView());
    const first = await run(
      session,
      "rows.read",
      { offset: 0, limit: 1 },
      "replay"
    );
    const again = await run(
      session,
      "rows.read",
      { offset: 0, limit: 1 },
      "replay"
    );

    expect(again.idempotencyKey).toBe("replay");
    expect(again.result).toEqual(first.result);
  });

  it("resolves a 1-based position to the row key at it", async () => {
    const session = await mount(serverView());
    const result = await run(
      session,
      "rows.resolve",
      {
        position: 2,
        scope: "visible",
        expectedRevision: session.manifest().viewRevision,
      },
      "resolve-1"
    );

    expect(result.ok).toBe(true);
    expect(result.result).toMatchObject({ rowKey: "2", position: 2 });
  });

  it("refuses a position past the end rather than inventing a row", async () => {
    const session = await mount(serverView());
    const result = await run(
      session,
      "rows.resolve",
      {
        position: 99,
        scope: "visible",
        expectedRevision: session.manifest().viewRevision,
      },
      "resolve-past"
    );

    expect(result.ok).toBe(false);
    expect(result.error?.message).toMatch(/no row at 1-based position 99/);
  });

  it("passes a row key straight back without looking it up", async () => {
    const session = await mount(serverView());
    const result = await run(
      session,
      "rows.resolve",
      { rowKey: "3" },
      "resolve-key"
    );

    expect(result.result).toMatchObject({ rowKey: "3" });
  });
  it("reads a view whose rows hold values JSON cannot encode", async () => {
    // Host rows are the host's type: a database id is often a BigInt, and a
    // row may point back at its parent. Neither may break the binding.
    const parent = { id: "0", name: "Root", team: "Core" } as Row & {
      child?: unknown;
    };
    const rows = [
      { ...ROWS[0]!, views: 9007199254740993n },
      Object.assign(parent, { child: parent }),
    ];
    const session = await mount({ ...serverView(), rows });
    const result = await run(
      session,
      "rows.read",
      { offset: 0, limit: 10 },
      "r-unencodable"
    );

    expect(result.ok).toBe(true);
    expect(windowOf(result).rows.map((row) => row.rowKey)).toEqual(["1", "0"]);
  });
});

describe("agent binding without an engine — writing", () => {
  it("cancels a retained server session after Angular table destruction before admission", async () => {
    const onCellEdit = vi.fn();
    let attached: AgentSession | undefined;
    const table = mountRuntime({
      features: [
        tableAgent({
          tableId: "destroyed-server",
          approval: "never",
          commit: "immediate",
          columns: { name: { type: "string", writable: true } },
          bridge: {
            attach: (session) => {
              attached = session;
            },
          },
        }),
        { id: "editing" },
      ],
      view: serverView({ editing: { onCellEdit } }),
    });
    await table.fixture.whenStable();
    const retained = attached;
    if (!retained)
      throw new Error("The Angular table did not attach its session");
    const revision = retained.manifest().viewRevision;
    table.unmount();
    const admissionRead = vi.spyOn(table.runtime, "view");

    const result = await retained.execute(
      "edit.cells",
      { edits: [{ rowKey: "1", column: "name", value: "After destruction" }] },
      revision,
      "destroyed-server-edit"
    );

    expect(result).toMatchObject({ ok: false, error: { code: "cancelled" } });
    expect(onCellEdit).not.toHaveBeenCalled();
    expect(admissionRead).not.toHaveBeenCalled();
  });

  it("edits a cell through the host's own callback", async () => {
    const onCellEdit = vi.fn();
    const session = await mount(
      serverView({ editing: { onCellEdit } }),
      { commit: "immediate" },
      ["editing"]
    );
    const result = await run(
      session,
      "edit.cells",
      { edits: [{ rowKey: "1", column: "name", value: "Ada L." }] },
      "edit-1"
    );

    expect(result.ok).toBe(true);
    expect(onCellEdit).toHaveBeenCalledWith(ROWS[0], "name", "Ada L.");
  });

  it("refuses an edit to a row the current view does not hold", async () => {
    const onCellEdit = vi.fn();
    const session = await mount(
      serverView({ editing: { onCellEdit } }),
      { commit: "immediate" },
      ["editing"]
    );
    const result = await run(
      session,
      "edit.cells",
      { edits: [{ rowKey: "missing", column: "name", value: "x" }] },
      "edit-missing"
    );

    // The envelope still succeeds — the row-level report is where a partial
    // write says what it could not do.
    expect(result.result).toMatchObject({
      applied: false,
      results: [
        {
          rowKey: "missing",
          column: "name",
          ok: false,
          error: { message: 'row "missing" is not in the current view' },
        },
      ],
    });
    expect(onCellEdit).not.toHaveBeenCalled();
  });

  it("stages a cell as text when the commit policy stages", async () => {
    const stageCell = vi.fn();
    const session = await mount(serverView({ editing: { stageCell } }), {}, [
      "editing",
    ]);
    const result = await run(
      session,
      "edit.cells",
      { edits: [{ rowKey: "2", column: "name", value: 7 }] },
      "stage-1"
    );

    expect(result.ok).toBe(true);
    expect(stageCell).toHaveBeenCalledWith(ROWS[1], "2", "name", "7");
  });

  it("refuses a direct write when only the batch channel is wired", async () => {
    const stageCell = vi.fn();
    const session = await mount(
      serverView({ editing: { stageCell } }),
      { commit: "immediate" },
      ["editing"]
    );
    const result = await run(
      session,
      "edit.cells",
      { edits: [{ rowKey: "1", column: "name", value: "x" }] },
      "edit-batch-only"
    );

    expect(session.manifest().capabilities).not.toContain("edit.cells");
    expect(result.ok).toBe(false);
    expect(result.error?.message).toMatch(/edit\.cells" is not wired/);
    expect(stageCell).not.toHaveBeenCalled();
  });

  it("refuses to stage when batch editing is not composed", async () => {
    const onCellEdit = vi.fn();
    const session = await mount(serverView({ editing: { onCellEdit } }), {}, [
      "editing",
    ]);
    const result = await run(
      session,
      "edit.cells",
      { edits: [{ rowKey: "1", column: "name", value: "x" }] },
      "stage-unwired"
    );

    expect(result.ok).toBe(false);
    expect(session.manifest().capabilities).not.toContain("edit.cells");
    expect(result.error?.message).toMatch(/edit\.cells" is not wired/);
    expect(onCellEdit).not.toHaveBeenCalled();
  });

  it("refuses to stage a row the current view does not hold", async () => {
    const stageCell = vi.fn();
    const session = await mount(serverView({ editing: { stageCell } }), {}, [
      "editing",
    ]);
    const result = await run(
      session,
      "edit.cells",
      { edits: [{ rowKey: "missing", column: "name", value: "x" }] },
      "stage-missing"
    );

    expect(result.ok).toBe(false);
    expect(result.error?.message).toMatch(/is not in the current view/);
    expect(stageCell).not.toHaveBeenCalled();
  });

  it("refuses an edit that names no column", async () => {
    const onCellEdit = vi.fn();
    const session = await mount(
      serverView({ editing: { onCellEdit } }),
      { commit: "immediate" },
      ["editing"]
    );
    const result = await run(
      session,
      "edit.cells",
      { edits: [{ rowKey: "1", value: "x" }] },
      "edit-no-column"
    );

    expect(result.ok).toBe(false);
    expect(result.error?.message).toMatch(/column is required/);
    expect(onCellEdit).not.toHaveBeenCalled();
  });

  it("replaces the selection through the view's own selection", async () => {
    const replace = vi.fn();
    const session = await mount(
      serverView({ selection: { selectedIds: new Set<string>(), replace } })
    );
    const result = await run(
      session,
      "view.setSelection",
      { ids: ["1", "3"] },
      "select-1"
    );

    expect(result.ok).toBe(true);
    expect(replace).toHaveBeenCalledWith(["1", "3"]);
  });

  it("groups by a column through the view's grouping state", async () => {
    const setGroupBy = vi.fn();
    const session = await mount(
      {
        ...serverView({
          groupingState: {
            groupBy: [],
            aggregateOverrides: {},
            columnLabel: (key) => key,
            setGroupBy,
          },
        }),
        sourceCapabilities: {
          fullDataset: true,
          grouping: "client",
          selectAcrossPages: true,
          exportScope: "all",
          totalCount: "exact",
        },
      },
      {},
      // The grouping panel: grouping is offered to an agent only where it is
      // live state the setter can actually move.
      ["grouping-panel"]
    );
    const result = await run(
      session,
      "view.setGroupBy",
      { key: "team" },
      "group-1"
    );

    expect(result.ok).toBe(true);
    expect(setGroupBy).toHaveBeenCalledWith(["team"]);
  });
});

describe("agent binding without an engine — filters", () => {
  const filterSession = (setExtras: () => void, clearExtras: () => void) =>
    mount(serverView({ query: { ...QUERY, setExtras, clearExtras } }), {}, [
      "filters",
    ]);

  it("sets the extras a filter object names", async () => {
    const setExtras = vi.fn();
    const clearExtras = vi.fn();
    const session = await filterSession(setExtras, clearExtras);
    const result = await run(
      session,
      "view.setFilters",
      { filters: { team: "Docs" } },
      "filter-1"
    );

    expect(result.ok).toBe(true);
    expect(setExtras).toHaveBeenCalledWith({ team: "Docs" });
    expect(clearExtras).not.toHaveBeenCalled();
  });

  it("clears the extras for an empty object", async () => {
    const setExtras = vi.fn();
    const clearExtras = vi.fn();
    const session = await filterSession(setExtras, clearExtras);
    const result = await run(
      session,
      "view.setFilters",
      { filters: {} },
      "filter-empty"
    );

    expect(result.ok).toBe(true);
    expect(clearExtras).toHaveBeenCalledTimes(1);
    expect(setExtras).not.toHaveBeenCalled();
  });

  it("clears the extras when the filter argument is null", async () => {
    const setExtras = vi.fn();
    const clearExtras = vi.fn();
    const session = await filterSession(setExtras, clearExtras);
    const result = await run(
      session,
      "view.setFilters",
      { filters: null },
      "filter-null"
    );

    expect(result.ok).toBe(true);
    expect(clearExtras).toHaveBeenCalledTimes(1);
    expect(setExtras).not.toHaveBeenCalled();
  });

  it("refuses a filter argument that is not an object", async () => {
    const session = await filterSession(vi.fn(), vi.fn());
    const result = await run(
      session,
      "view.setFilters",
      { filters: ["team"] },
      "filter-array"
    );

    expect(result.ok).toBe(false);
    expect(result.error?.message).toMatch(/requires a filter object/);
  });
});

describe("agent binding without an engine — what it will not fake", () => {
  it("offers the view operations the published query actually wires", async () => {
    const session = await mount(serverView({ query: QUERY }));

    expect(session.catalog().map((entry) => entry.key)).toContain(
      "view.setPage"
    );
  });

  it("does not offer paging when the view publishes no query at all", async () => {
    const session = await mount(serverView());

    expect(session.catalog().map((entry) => entry.key)).not.toContain(
      "view.setPage"
    );
  });
});

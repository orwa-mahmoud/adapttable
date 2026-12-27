import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  EditConflictStore,
  ReconcileLiveBatchEdit,
  ReconcileLiveEdit,
  ReconcileLiveRowEdit,
} from "./editConflictView";

interface Row {
  id: string;
  name: string;
}
const opened: Row = { id: "1", name: "Ada" };
const live: Row = { id: "1", name: "Ada Lovelace" };

function cellInput(
  active: boolean,
  rows: readonly Row[] = [live]
): ReconcileLiveEdit<Row> {
  return {
    active: active ? { rowId: "1", columnKey: "name" } : null,
    openedRow: active ? opened : undefined,
    draft: "Typed",
    rows,
    columns: [{ key: "name", editable: true }],
    rowKey: (row: Row) => row.id,
    policy: "ask",
    keep: () => undefined,
    take: () => undefined,
  } as unknown as ReconcileLiveEdit<Row>;
}

const shared = {
  rows: [live],
  columns: [{ key: "name", editable: true }],
  rowKey: (row: Row) => row.id,
  policy: "ask",
} as const;
const seeds = { name: "Ada" };
const drafts = { name: "Typed" };

function rowInput(
  open: boolean,
  answers: Partial<Pick<ReconcileLiveRowEdit<Row>, "accept" | "take">> = {}
): ReconcileLiveRowEdit<Row> {
  return {
    ...shared,
    activeRowId: open ? "1" : null,
    seeds: open ? seeds : undefined,
    drafts: open ? drafts : {},
    accept: () => undefined,
    take: () => undefined,
    ...answers,
  };
}

function batchInput(open: boolean): ReconcileLiveBatchEdit<Row> {
  return {
    ...shared,
    entries: open ? [{ rowId: "1", seeds, drafts }] : [],
    accept: () => undefined,
    take: () => undefined,
  };
}

/** A fresh copy of the module, so its page-wide cache starts empty. */
async function freshModule() {
  vi.resetModules();
  return import("./deferredEditConflict");
}

afterEach(() => {
  vi.doUnmock("./editConflict");
  vi.restoreAllMocks();
});

describe("createDeferredEditConflictStore", () => {
  it("asks nothing and loads nothing while no edit is open", async () => {
    const { createDeferredEditConflictStore } = await freshModule();
    const store = createDeferredEditConflictStore<Row>();
    store.reconcile(cellInput(false));
    expect(store.getSnapshot().current).toBeNull();
    await Promise.resolve();
    expect(store.getSnapshot().current).toBeNull();
  });

  it("loads on the first open edit and replays the latest input", async () => {
    const { createDeferredEditConflictStore, loadEditConflictStore } =
      await freshModule();
    const store = createDeferredEditConflictStore<Row>();
    const heard = vi.fn();
    store.subscribe(heard);
    store.reconcile(cellInput(true));
    expect(store.getSnapshot().current).toBeNull();
    // The store's own load started first; once this one settles, the module
    // is in and only the store's replay is left.
    await loadEditConflictStore();
    await vi.waitFor(() => {
      expect(store.getSnapshot().current).toMatchObject({
        unit: "cell",
        rowId: "1",
        incomingValue: "Ada Lovelace",
      });
    });
    expect(heard).toHaveBeenCalled();
  });

  it("forgets an edit that closed before the store arrived", async () => {
    const { createDeferredEditConflictStore, loadEditConflictStore } =
      await freshModule();
    const store = createDeferredEditConflictStore<Row>();
    store.reconcile(cellInput(true));
    store.reconcile(cellInput(false));
    // The same module import the store is waiting on.
    await loadEditConflictStore();
    await Promise.resolve();
    expect(store.getSnapshot().current).toBeNull();
  });

  it.each<[string, (store: EditConflictStore<Row>, open: boolean) => void]>([
    ["row form", (store, open) => store.reconcileRow(rowInput(open))],
    ["batch", (store, open) => store.reconcileBatch(batchInput(open))],
  ])(
    "asks about an open %s once the store arrives, and not about a closed one",
    async (_name, reconcile) => {
      const { createDeferredEditConflictStore, loadEditConflictStore } =
        await freshModule();
      const openTable = createDeferredEditConflictStore<Row>();
      const closedTable = createDeferredEditConflictStore<Row>();
      reconcile(openTable, true);
      reconcile(closedTable, true);
      reconcile(closedTable, false);
      expect(openTable.getSnapshot().contested.size).toBe(0);
      await loadEditConflictStore();
      await vi.waitFor(() => {
        const asked = [...openTable.getSnapshot().contested.values()];
        expect(asked.map((cell) => cell.incoming)).toEqual(["Ada Lovelace"]);
      });
      expect(closedTable.getSnapshot().contested.size).toBe(0);
      // The loaded store hears the edit close.
      reconcile(openTable, false);
      expect(openTable.getSnapshot().contested.size).toBe(0);
    }
  );

  it("carries the reader's answers to the store that loaded", async () => {
    const { createDeferredEditConflictStore } = await freshModule();
    const store = createDeferredEditConflictStore<Row>();
    const keep = vi.fn();
    const take = vi.fn();
    const input = (name: string): ReconcileLiveEdit<Row> => ({
      ...cellInput(true, [{ id: "1", name }]),
      keep,
      take,
    });
    const asked = () => store.getSnapshot().current?.incomingValue;
    // Nothing is asked yet, so there is nothing to answer.
    store.keep();
    store.take();
    store.clear();
    store.reconcile(input("Augusta"));
    await vi.waitFor(() => {
      expect(asked()).toBe("Augusta");
    });

    store.keep();
    expect(keep).toHaveBeenCalledExactlyOnceWith({ id: "1", name: "Augusta" });
    expect(asked()).toBeUndefined();

    store.reconcile(input("Byron"));
    store.take();
    expect(take).toHaveBeenCalledExactlyOnceWith(
      { id: "1", name: "Byron" },
      "Byron"
    );
    expect(asked()).toBeUndefined();

    store.reconcile(input("King"));
    expect(asked()).toBe("King");
    store.clear();
    expect(asked()).toBeUndefined();
  });

  it("carries a cell's answer and a row's new id to the store that loaded", async () => {
    const { createDeferredEditConflictStore } = await freshModule();
    const store = createDeferredEditConflictStore<Row>();
    const accept = vi.fn();
    const take = vi.fn();
    const contested = () => store.getSnapshot().contested.size;
    const ask = async () => {
      store.reconcileRow(rowInput(true, { accept, take }));
      await vi.waitFor(() => {
        expect(contested()).toBe(1);
      });
    };
    store.keepCell("1", "name");
    store.takeCell("1", "name");
    store.rekey({ ids: new Map(), rows: new Map() });
    expect(accept).not.toHaveBeenCalled();

    await ask();
    store.keepCell("1", "name");
    expect(accept).toHaveBeenCalledExactlyOnceWith(live, ["name"]);
    expect(contested()).toBe(0);

    await ask();
    store.rekey({
      ids: new Map([["1", "7"]]),
      rows: new Map([["7", { ...live, id: "7" }]]),
    });
    store.takeCell("1", "name");
    expect(take).not.toHaveBeenCalled();
    store.takeCell("7", "name");
    expect(take).toHaveBeenCalledExactlyOnceWith(live, ["name"]);
    expect(contested()).toBe(0);
  });

  it("tells a table nothing after it stopped listening", async () => {
    const { createDeferredEditConflictStore } = await freshModule();
    const store = createDeferredEditConflictStore<Row>();
    const gone = vi.fn();
    const stop = store.subscribe(gone);
    stop();
    store.reconcile(cellInput(true));
    await vi.waitFor(() => {
      expect(store.getSnapshot().current).not.toBeNull();
    });
    expect(gone).not.toHaveBeenCalled();
  });

  it("gives later tables the store at once once it has loaded", async () => {
    const { createDeferredEditConflictStore, loadEditConflictStore } =
      await freshModule();
    await loadEditConflictStore();
    const store = createDeferredEditConflictStore<Row>();
    store.reconcile(cellInput(true));
    expect(store.getSnapshot().current).toMatchObject({ unit: "cell" });
  });

  it("reports a load that fails and tries again on the next open edit", async () => {
    const error = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    vi.resetModules();
    let fail = true;
    vi.doMock("./editConflict", async (original) => {
      if (fail) throw new Error("offline");
      return original();
    });
    const { createDeferredEditConflictStore, loadEditConflictStore } =
      await import("./deferredEditConflict");
    const store = createDeferredEditConflictStore<Row>();
    store.reconcile(cellInput(true));
    await vi.waitFor(() => {
      expect(error).toHaveBeenCalled();
    });
    expect(store.getSnapshot().current).toBeNull();
    fail = false;
    store.reconcile(cellInput(true));
    await loadEditConflictStore();
    await vi.waitFor(() => {
      expect(store.getSnapshot().current).toMatchObject({ unit: "cell" });
    });
  });
});

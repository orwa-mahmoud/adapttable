import { describe, expect, it, vi } from "vitest";

import {
  applyRowPatches,
  applyRowPatchesWithLog,
  insertRow,
  logForCommit,
  rekeyRow,
  removeRow,
  rowPatchLog,
  rowPatchLogStartsAt,
  rowRekeys,
  updateRow,
} from "../rows/patch";
import {
  commitRowRekeys,
  onRowRekeyMoves,
  onRowRekeys,
  rekeyedIds,
  rekeyIdList,
  rekeyIdMap,
  rekeyIdRecord,
  rekeyIdSet,
  rekeyRowIdSet,
  rekeyRowPins,
  rekeyTableRows,
} from "./rowRekeys";
import { createTableStore, defineSlice } from "./tableStore";

interface Row {
  readonly id: string;
  readonly ref: string;
}

const getRowId = (row: Row): string => row.id;
const ROWS: readonly Row[] = [
  { id: "a", ref: "ra" },
  { id: "b", ref: "rb" },
];

describe("row rekeys in a table's state", () => {
  it("remaps every registered piece of state in one change", () => {
    const store = createTableStore();
    const selected = defineSlice<ReadonlySet<string>>(
      "selected",
      () => new Set(["a", "b"])
    );
    const pinned = defineSlice<readonly string[]>("pinned", () => ["a"]);
    onRowRekeys<Row>(store, (log) => {
      store.batch((writer) =>
        writer.update(selected, (ids) =>
          rekeyIdSet(ids, rekeyedIds(log, getRowId))
        )
      );
    });
    onRowRekeys<Row>(store, (log) => {
      store.batch((writer) =>
        writer.update(pinned, (ids) =>
          rekeyIdList(ids, rekeyedIds(log, getRowId))
        )
      );
    });
    const heardSelected = vi.fn();
    const heardPinned = vi.fn();
    store.slice(selected).subscribe(heardSelected);
    store.slice(pinned).subscribe(heardPinned);
    const log = applyRowPatchesWithLog(
      ROWS,
      [rekeyRow<Row>("a", { id: "a2" })],
      getRowId
    );
    rekeyTableRows(store, log);
    expect([...store.read(selected)]).toEqual(["a2", "b"]);
    expect(store.read(pinned)).toEqual(["a2"]);
    expect(heardSelected).toHaveBeenCalledTimes(1);
    expect(heardPinned).toHaveBeenCalledTimes(1);
  });

  it("does nothing for a log that rekeyed no row, and stops calling a released handler", () => {
    const store = createTableStore();
    const handler = vi.fn();
    const release = onRowRekeys(store, handler);
    rekeyTableRows(
      store,
      applyRowPatchesWithLog(
        ROWS,
        [updateRow<Row>("a", { ref: "x" })],
        getRowId
      )
    );
    expect(handler).not.toHaveBeenCalled();
    release();
    rekeyTableRows(
      store,
      applyRowPatchesWithLog(ROWS, [rekeyRow<Row>("a", { id: "a2" })], getRowId)
    );
    expect(handler).not.toHaveBeenCalled();
  });

  it("commits the rekeys of new data whose log continues from the previous data", () => {
    const store = createTableStore();
    const handler = vi.fn();
    onRowRekeys(store, handler);
    const log = applyRowPatchesWithLog(
      ROWS,
      [rekeyRow<Row>("b", { id: "b2" })],
      getRowId
    );
    commitRowRekeys(store, [...ROWS], log.rows);
    expect(handler).not.toHaveBeenCalled();
    commitRowRekeys(store, ROWS, log.rows);
    expect(handler).toHaveBeenCalledTimes(1);
    commitRowRekeys(store, log.rows, log.rows);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("carries the next commit to state that starts following after one passed", () => {
    const store = createTableStore();
    const handler = vi.fn();
    const first = applyRowPatchesWithLog(
      ROWS,
      [rekeyRow<Row>("a", { id: "a2" })],
      getRowId
    );
    commitRowRekeys(store, ROWS, first.rows);
    onRowRekeys<Row>(store, (log) => {
      handler([...rowRekeys(log)]);
    });
    const second = applyRowPatchesWithLog(
      first.rows,
      [rekeyRow<Row>("b", { id: "b2" })],
      getRowId
    );
    commitRowRekeys(store, first.rows, second.rows);
    expect(handler).toHaveBeenCalledExactlyOnceWith([["b", "b2"]]);
  });

  it("hands a registered target the rekey map", () => {
    const store = createTableStore();
    const target = { rekey: vi.fn() };
    onRowRekeyMoves(store, target);
    rekeyTableRows(
      store,
      applyRowPatchesWithLog(ROWS, [rekeyRow<Row>("a", { id: "a2" })], getRowId)
    );
    expect(target.rekey).toHaveBeenCalledWith({
      ids: new Map([["a", "a2"]]),
      rows: new Map([["a2", { id: "a2", ref: "ra" }]]),
      removed: new Set(),
    });
  });

  it("names the rows a log took away by the id they had before it", () => {
    const store = createTableStore();
    const target = { rekey: vi.fn() };
    onRowRekeyMoves(store, target);
    const apply = (
      patches: Parameters<typeof applyRowPatchesWithLog<Row>>[1]
    ) => rekeyTableRows(store, applyRowPatchesWithLog(ROWS, patches, getRowId));
    apply([removeRow("a")]);
    expect(target.rekey).toHaveBeenLastCalledWith(
      expect.objectContaining({ removed: new Set(["a"]) })
    );
    // Rekeyed, then removed: the state still knows it by its old id.
    apply([rekeyRow<Row>("b", { id: "b2" }), removeRow("b2")]);
    expect(target.rekey).toHaveBeenLastCalledWith(
      expect.objectContaining({ ids: new Map(), removed: new Set(["b"]) })
    );
    // Taken out and put back: the row is still there.
    apply([removeRow("a"), insertRow<Row>({ id: "a", ref: "back" })]);
    expect(target.rekey).toHaveBeenLastCalledWith(
      expect.objectContaining({ removed: new Set() })
    );
  });
});

describe("rekeyedIds", () => {
  it("maps an id another function derives, which a row-id rekey may leave alone", () => {
    const log = applyRowPatchesWithLog(
      ROWS,
      [
        rekeyRow<Row>("a", { id: "a2" }),
        rekeyRow<Row>("b", { id: "b2", ref: "rb2" }),
      ],
      getRowId
    );
    expect([...rekeyedIds(log, (row: Row) => row.ref)]).toEqual([
      ["rb", "rb2"],
    ]);
    expect([...rekeyedIds(log, getRowId)]).toEqual([
      ["a", "a2"],
      ["b", "b2"],
    ]);
  });

  it("follows a custom selection id to the row's value after a later update", () => {
    const rows: readonly Row[] = [{ id: "a", ref: "x" }];
    const log = applyRowPatchesWithLog(
      rows,
      [
        rekeyRow<Row>("a", { id: "b", ref: "y" }),
        updateRow<Row>("b", { ref: "z" }),
      ],
      getRowId
    );
    expect([...rekeyedIds(log, (row) => row.ref)]).toEqual([["x", "z"]]);
    expect([...rekeyedIds(log, getRowId)]).toEqual([["a", "b"]]);
  });

  it("collapses chained rekeys, drops a rekey back, and omits a removed row", () => {
    const rows: readonly Row[] = [
      { id: "a", ref: "x" },
      { id: "c", ref: "c" },
    ];
    const chained = applyRowPatchesWithLog(
      rows,
      [
        rekeyRow<Row>("a", { id: "b", ref: "y" }),
        rekeyRow<Row>("b", { id: "d", ref: "z" }),
      ],
      getRowId
    );
    expect([...rekeyedIds(chained, (row) => row.ref)]).toEqual([["x", "z"]]);
    expect([...rekeyedIds(chained, getRowId)]).toEqual([["a", "d"]]);
    const back = applyRowPatchesWithLog(
      rows,
      [
        rekeyRow<Row>("a", { id: "b", ref: "y" }),
        rekeyRow<Row>("b", { id: "a", ref: "x" }),
      ],
      getRowId
    );
    expect([...rekeyedIds(back, (row) => row.ref)]).toEqual([]);
    expect([...rekeyedIds(back, getRowId)]).toEqual([]);
    const removed = applyRowPatchesWithLog(
      rows,
      [rekeyRow<Row>("a", { id: "b", ref: "y" }), removeRow("b")],
      getRowId
    );
    expect([...rekeyedIds(removed, (row) => row.ref)]).toEqual([]);
    expect([...rekeyedIds(removed, getRowId)]).toEqual([]);
  });
});

describe("the remappers", () => {
  const map = new Map([["a", "a2"]]);
  it("hand back the same value when no id moved", () => {
    const set = new Set(["x"]);
    const list = ["x"];
    const record = { x: 1 };
    expect(rekeyIdSet(set, map)).toBe(set);
    expect(rekeyIdList(list, map)).toBe(list);
    expect(rekeyIdRecord(record, map)).toBe(record);
    const byId = new Map([["x", 1]]);
    expect(rekeyIdMap(byId, map)).toBe(byId);
  });
  it("move each id to its new key and keep the rest in place", () => {
    expect([...rekeyIdSet(new Set(["a", "b"]), map)]).toEqual(["a2", "b"]);
    expect(rekeyIdList(["b", "a"], map)).toEqual(["b", "a2"]);
    expect(rekeyIdRecord({ a: 1, b: 2 }, map)).toEqual({ a2: 1, b: 2 });
    expect([
      ...rekeyIdMap(
        new Map([
          ["a", 1],
          ["b", 2],
        ]),
        map
      ),
    ]).toEqual([
      ["a2", 1],
      ["b", 2],
    ]);
  });
});

describe("rekeys across separately applied patches", () => {
  const rows: readonly Row[] = [{ id: "a", ref: "x" }];

  function follow(initial: readonly string[], getId: (row: Row) => string) {
    const store = createTableStore();
    let selected = [...initial];
    onRowRekeys<Row>(store, (log) => {
      selected = [...rekeyIdSet(new Set(selected), rekeyedIds(log, getId))];
    });
    return { store, read: () => selected };
  }

  it("moves selection when a later update commits with the rekey", () => {
    const { store, read } = follow(["a"], getRowId);
    const rekeyed = applyRowPatches(
      rows,
      [rekeyRow<Row>("a", { id: "b", ref: "y" })],
      getRowId
    );
    const updated = applyRowPatches(
      rekeyed,
      [updateRow<Row>("b", { ref: "z" })],
      getRowId
    );
    const log = rowPatchLog(updated);
    expect(log && rowPatchLogStartsAt(log, rows)).toBe(false);
    expect(log && rowPatchLogStartsAt(log, rekeyed)).toBe(true);
    const applicable = log && logForCommit(log, rows);
    expect(applicable && rowRekeys(applicable)).toEqual(new Map([["a", "b"]]));
    const heard = vi.fn();
    onRowRekeys(store, heard);
    commitRowRekeys(store, rows, updated);
    expect(read()).toEqual(["b"]);
    commitRowRekeys(store, rows, updated);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(read()).toEqual(["b"]);
    expect(log?.events).toHaveLength(1);
    expect(Object.keys(log ?? {})).toEqual(["rows", "events"]);
  });

  it.each(["table id", "external id"] as const)(
    "remaps both tables sharing the same patch result when the %s table commits first",
    (first) => {
      const tableId = follow(["a"], getRowId);
      const externalId = follow(["x"], (row) => row.ref);
      const rekeyed = applyRowPatches(
        rows,
        [rekeyRow<Row>("a", { id: "b", ref: "y" })],
        getRowId
      );
      const final = applyRowPatches(
        rekeyed,
        [updateRow<Row>("b", { ref: "z" })],
        getRowId
      );
      const order =
        first === "table id" ? [tableId, externalId] : [externalId, tableId];
      for (const table of order) commitRowRekeys(table.store, rows, final);
      expect(tableId.read()).toEqual(["b"]);
      expect(externalId.read()).toEqual(["z"]);
    }
  );

  it("follows every rekey after each table's last commit", () => {
    const early = follow(["a"], getRowId);
    const late = follow(["a"], getRowId);
    const first = applyRowPatches(
      rows,
      [rekeyRow<Row>("a", { id: "b" })],
      getRowId
    );
    commitRowRekeys(early.store, rows, first);
    expect(early.read()).toEqual(["b"]);
    const second = applyRowPatches(
      first,
      [rekeyRow<Row>("b", { id: "c" })],
      getRowId
    );
    const final = applyRowPatches(
      second,
      [updateRow<Row>("c", { ref: "z" })],
      getRowId
    );
    commitRowRekeys(early.store, first, final);
    commitRowRekeys(late.store, rows, final);
    expect(early.read()).toEqual(["c"]);
    expect(late.read()).toEqual(["c"]);
  });

  it("follows an external id that the second call changes", () => {
    const { store, read } = follow(["x"], (row) => row.ref);
    const rekeyed = applyRowPatches(
      rows,
      [rekeyRow<Row>("a", { id: "b", ref: "y" })],
      getRowId
    );
    const updated = applyRowPatches(
      rekeyed,
      [updateRow<Row>("b", { ref: "z" })],
      getRowId
    );
    commitRowRekeys(store, rows, updated);
    expect(read()).toEqual(["z"]);
  });

  it("moves each selection to its own row when two rows swap ids", () => {
    const first = follow(["a"], getRowId);
    const second = follow(["b"], getRowId);
    const movedAside = applyRowPatches(
      ROWS,
      [rekeyRow<Row>("a", { id: "temp" })],
      getRowId
    );
    const swapped = applyRowPatches(
      movedAside,
      [rekeyRow<Row>("b", { id: "a" }), rekeyRow<Row>("temp", { id: "b" })],
      getRowId
    );
    commitRowRekeys(first.store, ROWS, swapped);
    commitRowRekeys(second.store, ROWS, swapped);
    expect(first.read()).toEqual(["b"]);
    expect(second.read()).toEqual(["a"]);
  });

  it("does not apply a rekey from a different branch of the same data", () => {
    const table = follow(["b"], getRowId);
    const sibling = applyRowPatches(
      rows,
      [rekeyRow<Row>("a", { id: "b" })],
      getRowId
    );
    const branch = applyRowPatches(
      rows,
      [rekeyRow<Row>("a", { id: "c" })],
      getRowId
    );
    const final = applyRowPatches(
      branch,
      [updateRow<Row>("c", { ref: "z" })],
      getRowId
    );
    commitRowRekeys(table.store, sibling, final);
    expect(table.read()).toEqual(["b"]);
  });

  it("collapses a chained rekey that was applied in two calls", () => {
    const { store, read } = follow(["a"], getRowId);
    const first = applyRowPatches(
      rows,
      [rekeyRow<Row>("a", { id: "b" })],
      getRowId
    );
    const second = applyRowPatches(
      first,
      [rekeyRow<Row>("b", { id: "c" })],
      getRowId
    );
    commitRowRekeys(store, rows, second);
    expect(read()).toEqual(["c"]);
  });

  it("keeps each commit incremental when the host commits after every call", () => {
    const { store, read } = follow(["a"], getRowId);
    const rekeyed = applyRowPatches(
      rows,
      [rekeyRow<Row>("a", { id: "b" })],
      getRowId
    );
    commitRowRekeys(store, rows, rekeyed);
    expect(read()).toEqual(["b"]);
    const updated = applyRowPatches(
      rekeyed,
      [updateRow<Row>("b", { ref: "z" })],
      getRowId
    );
    commitRowRekeys(store, rekeyed, updated);
    expect(read()).toEqual(["b"]);
  });

  it("leaves selection on a replacement array that is not a patch", () => {
    const { store, read } = follow(["a"], getRowId);
    commitRowRekeys(store, rows, [{ id: "b", ref: "x" }]);
    expect(read()).toEqual(["a"]);
  });
});

describe("the row-id recipes", () => {
  const log = applyRowPatchesWithLog(
    ROWS,
    [rekeyRow<Row>("a", { id: "a2" })],
    getRowId
  ) as Parameters<typeof rekeyRowIdSet>[1];
  it("move an open row and a pinned row, keeping the pin's side and place", () => {
    expect([...rekeyRowIdSet(new Set(["a", "b"]), log)]).toEqual(["a2", "b"]);
    expect(rekeyRowPins({ top: ["b", "a"], bottom: [] }, log)).toEqual({
      top: ["b", "a2"],
      bottom: [],
    });
    const untouched = { top: ["b"], bottom: [] };
    expect(rekeyRowPins(untouched, log)).toBe(untouched);
  });
});

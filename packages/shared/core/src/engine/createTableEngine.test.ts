/** @vitest-environment node */
import { describe, expect, it } from "vitest";

import type { ColumnModel } from "../contracts/columns";
import { createTableEngine } from "./createTableEngine";
import { createNeutralTable } from "./neutralTable";

interface Person {
  id: string;
  name: string;
  team: string;
  spend: number;
}

const people: Person[] = [
  { id: "1", name: "Ada", team: "eng", spend: 30 },
  { id: "2", name: "Alan", team: "ops", spend: 10 },
  { id: "3", name: "Grace", team: "eng", spend: 20 },
];

const columns: ColumnModel<Person>[] = [
  { key: "name", sortable: true },
  { key: "team", sortable: true },
  { key: "spend", sortable: true, sortValue: (row) => row.spend },
];

describe("createTableEngine", () => {
  it("sorts, filters, pages and resolves cell values without React", () => {
    const engine = createTableEngine({
      data: people,
      columns,
      rowKey: (row) => row.id,
      defaults: { limit: 2, sortLevels: [{ key: "spend", dir: "asc" }] },
      filterFn: (row, extra) =>
        extra.team === undefined || row.team === extra.team,
    });

    expect(engine.rows("page").map((row) => row.id)).toEqual(["2", "3"]);
    expect(engine.cellValue(people[0]!, "spend")).toBe(30);
    expect(engine.snapshot().total).toBe(3);

    engine.dispatch({ type: "setFilters", filters: { team: "eng" } });
    expect(engine.rows("page").map((row) => row.id)).toEqual(["3", "1"]);
    expect(engine.snapshot().total).toBe(2);

    engine.dispatch({ type: "setSearch", search: "ada" });
    expect(engine.rows("full").map((row) => row.id)).toEqual(["1"]);
    expect(engine.rows("page").map((row) => row.id)).toEqual(["1"]);

    engine.dispatch({ type: "setSearch", search: "" });
    engine.dispatch({ type: "setFilters", filters: {} });
    engine.dispatch({
      type: "setSortLevels",
      levels: [{ key: "name", dir: "desc" }],
    });
    expect(engine.rows("page").map((row) => row.name)).toEqual([
      "Grace",
      "Alan",
    ]);
    engine.dispose();
  });

  it("notifies only subscribed axes and refuses work after dispose", () => {
    const engine = createTableEngine({
      data: people,
      columns,
      rowKey: (row) => row.id,
    });
    const seen: string[] = [];
    const stopView = engine.subscribe(["view"], () => {
      seen.push("view");
    });
    const stopData = engine.subscribe(["data"], () => {
      seen.push("data");
    });
    engine.dispatch({ type: "setSearch", search: "g" });
    expect(seen).toEqual(["view"]);
    engine.invalidate(["data"], { data: [...people] });
    expect(seen).toEqual(["view", "data"]);
    stopView();
    stopData();
    engine.dispatch({ type: "setPage", page: 2 });
    expect(seen).toEqual(["view", "data"]);
    engine.dispose();
    expect(() => engine.snapshot()).toThrow(/disposed/);
  });

  it("looks up rows by key and follows i18n paths", () => {
    const engine = createTableEngine({
      data: [{ id: "1", nameEn: "Ada", nameAr: "آدا" }],
      columns: [{ key: "nameEn", i18n: { ar: "nameAr" } }],
      rowKey: (row) => row.id,
      locale: "ar",
    });
    const row = engine.rowByKey("1");
    expect(row).toBeDefined();
    expect(engine.cellValue(row!, "nameEn")).toBe("آدا");
    engine.dispose();
  });

  it("isolates two engines and exposes NeutralTable operations", () => {
    const left = createTableEngine({
      data: people,
      columns,
      rowKey: (row) => row.id,
      tableId: "left",
      defaults: { sortLevels: [{ key: "name", dir: "asc" }], limit: 10 },
    });
    const right = createTableEngine({
      data: people,
      columns,
      rowKey: (row) => row.id,
      tableId: "right",
      defaults: { sortLevels: [{ key: "name", dir: "desc" }], limit: 10 },
    });
    expect(left.rows("full").map((row) => row.name)[0]).toBe("Ada");
    expect(right.rows("full").map((row) => row.name)[0]).toBe("Grace");
    left.dispatch({ type: "setSearch", search: "alan" });
    expect(left.rows("full").map((row) => row.id)).toEqual(["2"]);
    expect(right.rows("full")).toHaveLength(3);
    const table = createNeutralTable(left, left.tableId);
    expect(table.tableId).toBe("left");
    expect(table.operations.setSortLevels).toBe(true);
    expect(table.rows("full").map((row) => row.id)).toEqual(["2"]);
    left.dispose();
    right.dispose();
  });

  it("bumps revisions on silent invalidate without notifying listeners", () => {
    const engine = createTableEngine({
      data: people,
      columns,
      rowKey: (row) => row.id,
    });
    const seen: string[] = [];
    engine.subscribe(["data"], () => {
      seen.push("data");
    });
    const before = engine.snapshot().revisions.data;
    engine.invalidate(["data"], { data: [...people] }, { silent: true });
    expect(engine.snapshot().revisions.data).toBe(before + 1);
    expect(seen).toEqual([]);
    engine.dispose();
  });

  it("uses dispatch search after configure and clears sort with undefined", () => {
    const engine = createTableEngine({
      data: people,
      columns,
      rowKey: (row) => row.id,
      defaults: { sortLevels: [{ key: "name", dir: "asc" }] },
    });
    engine.configure({ search: "Ada" });
    expect(engine.snapshot().search).toBe("Ada");
    expect(engine.rows("full").map((row) => row.id)).toEqual(["1"]);

    engine.dispatch({ type: "setSearch", search: "Grace" });
    expect(engine.snapshot().search).toBe("Grace");
    expect(engine.rows("full").map((row) => row.id)).toEqual(["3"]);

    engine.configure({ sortLevels: undefined });
    expect(engine.snapshot().sortLevels).toEqual([]);

    engine.configure({ groupBy: ["team"] });
    expect(engine.snapshot().groupBy).toEqual(["team"]);
    engine.configure({ groupBy: undefined });
    expect(engine.snapshot().groupBy).toEqual([]);
    engine.dispose();
  });

  it("reports the page it is showing and remembers the one requested", () => {
    const engine = createTableEngine({
      data: people,
      columns,
      rowKey: (row) => row.id,
      defaults: { limit: 1 },
    });
    engine.dispatch({ type: "setPage", page: 3 });
    expect(engine.snapshot().page).toBe(3);
    expect(engine.rows("page").map((row) => row.id)).toEqual(["3"]);

    // Shrinking the data leaves page 3 past the end.
    engine.invalidate(["data"], { data: [people[0]!] });
    const shrunk = engine.snapshot();
    expect(shrunk.total).toBe(1);
    expect(shrunk.lastPage).toBe(1);
    expect(shrunk.page).toBe(1);
    expect(shrunk.requestedPage).toBe(3);
    expect(engine.rows("page").map((row) => row.id)).toEqual(["1"]);

    // The request survives, so restoring the rows restores the page.
    engine.invalidate(["data"], { data: people });
    expect(engine.snapshot().page).toBe(3);
    expect(engine.rows("page").map((row) => row.id)).toEqual(["3"]);
    engine.dispose();
  });

  it("commits page and limit as one configure transaction", () => {
    const engine = createTableEngine({
      data: people,
      columns,
      rowKey: (row) => row.id,
      defaults: { limit: 1, page: 3 },
    });
    const seen: number[] = [];
    engine.subscribe(["view"], () => {
      seen.push(engine.snapshot().page);
    });

    // setLimit alone is a user action: it returns to page 1.
    engine.dispatch({ type: "setLimit", limit: 2 });
    expect(engine.snapshot().page).toBe(1);

    // configure replays controlled state without that reset.
    engine.configure({ page: 2, limit: 1 });
    expect(engine.snapshot().page).toBe(2);
    expect(engine.snapshot().limit).toBe(1);
    expect(seen).toEqual([1, 2]);

    // An unchanged transaction notifies nobody.
    engine.configure({ page: 2, limit: 1 });
    expect(seen).toEqual([1, 2]);
    engine.dispose();
  });

  it("moves the window on page or limit without re-deriving rows", () => {
    const engine = createTableEngine({
      data: people,
      columns,
      rowKey: (row) => row.id,
      defaults: { limit: 1, sortLevels: [{ key: "spend", dir: "asc" }] },
    });
    const derivedBefore = engine.rows("full");
    engine.configure({ page: 2 });
    // Paging slices an existing derivation; it never rebuilds it.
    expect(engine.rows("full")).toBe(derivedBefore);
    expect(engine.rows("page").map((row) => row.id)).toEqual(["3"]);
    engine.dispose();
  });

  it("applies a changed locale, pagination mode and row identity", () => {
    const engine = createTableEngine({
      data: [
        { id: "1", ref: "a", nameEn: "Ada", nameAr: "آدا" },
        { id: "2", ref: "b", nameEn: "Alan", nameAr: "آلان" },
      ],
      columns: [{ key: "nameEn", i18n: { ar: "nameAr" } }],
      rowKey: (row) => row.id,
      locale: "en",
      defaults: { limit: 1 },
    });
    const first = engine.rowByKey("1");
    expect(engine.cellValue(first!, "nameEn")).toBe("Ada");

    engine.configure({ locale: "ar" });
    expect(engine.cellValue(first!, "nameEn")).toBe("آدا");
    // New columns read through their own paths, not the ones read before.
    engine.configure({ columns: [{ key: "nameEn", i18n: { ar: "ref" } }] });
    expect(engine.cellValue(first!, "nameEn")).toBe("a");
    engine.configure({
      columns: [{ key: "nameEn", i18n: { ar: "nameAr" } }],
    });
    expect(engine.snapshot().revisions.schema).toBeGreaterThan(1);

    engine.configure({ paginationMode: "infinite" });
    engine.dispatch({ type: "setPage", page: 2 });
    expect(engine.rows("page")).toHaveLength(2);

    engine.configure({ getRowId: (row) => row.ref });
    expect(engine.rowByKey("1")).toBeUndefined();
    expect(engine.rowByKey("a")).toBeDefined();
    expect(engine.rowKey(first!)).toBe("a");
    engine.dispose();
  });

  it("re-derives on a bare data invalidate after an in-place mutation", () => {
    const rows = [
      { id: "1", name: "Ada", team: "eng", spend: 30 },
      { id: "2", name: "Alan", team: "ops", spend: 10 },
    ];
    const engine = createTableEngine({
      data: rows,
      columns,
      rowKey: (row) => row.id,
      defaults: { search: "ada" },
    });
    expect(engine.rows("full").map((row) => row.id)).toEqual(["1"]);

    rows[1]!.name = "Adalyn";
    engine.invalidate(["data"]);
    expect(engine.rows("full").map((row) => row.id)).toEqual(["1", "2"]);
    engine.dispose();
  });
});

describe("lookups by id", () => {
  interface Item {
    id: string;
    name: string;
  }
  const items = (names: string[]): Item[] =>
    names.map((name, index) => ({ id: String(index), name }));

  function engineWith(data: Item[]) {
    return createTableEngine<Item>({
      data,
      columns: [{ key: "name" }],
      rowKey: (row) => row.id,
    });
  }

  it("answers every read, repeated or missing, as a scan would", () => {
    const data = items(["Ada", "Grace", "Lin"]);
    const engine = engineWith(data);
    for (let read = 0; read < 3; read++) {
      expect(engine.rowByKey("2")).toBe(data[2]);
      expect(engine.rowByKey("0")).toBe(data[0]);
      expect(engine.rowByKey("9")).toBeUndefined();
    }
  });

  it("places a key in the host's data, whatever the search hides", () => {
    const data = items(["Ada", "Grace", "Lin"]);
    const engine = engineWith(data);
    engine.dispatch({ type: "setSearch", search: "lin" });
    expect(engine.rows("page")).toEqual([data[2]]);
    for (let read = 0; read < 2; read++) {
      expect(engine.rowIndex("2")).toBe(2);
      expect(engine.rowIndex("0")).toBe(0);
      expect(engine.rowIndex("9")).toBeUndefined();
    }
  });

  it("keeps the first row when two rows share a key", () => {
    const first = { id: "x", name: "first" };
    const engine = engineWith([first, { id: "x", name: "second" }]);
    expect(engine.rowByKey("x")).toBe(first);
    expect(engine.rowByKey("x")).toBe(first);
  });

  it("reads new rows, an in-place change and a new identity", () => {
    const engine = engineWith(items(["Ada", "Grace"]));
    expect(engine.rowByKey("1")?.name).toBe("Grace");
    expect(engine.rowByKey("1")?.name).toBe("Grace");
    const next = items(["Lin", "Mae"]);
    engine.stageCandidate({}, { data: next });
    engine.commitCandidate();
    expect(engine.rowByKey("1")).toBe(next[1]);
    expect(engine.rowByKey("1")).toBe(next[1]);
    // A row the host rekeys in place, then invalidates.
    next[1]!.id = "7";
    engine.invalidate(["data"]);
    expect(engine.rowByKey("7")).toBe(next[1]);
    expect(engine.rowByKey("1")).toBeUndefined();
    engine.configure({ getRowId: (row: Item) => row.name });
    expect(engine.rowByKey("Mae")).toBe(next[1]);
    expect(engine.rowByKey("Mae")).toBe(next[1]);
    expect(engine.rowByKey("7")).toBeUndefined();
  });

  it("gives a staged candidate its own rows", () => {
    const engine = engineWith(items(["Ada", "Grace"]));
    expect(engine.rowByKey("0")?.name).toBe("Ada");
    expect(engine.rowByKey("0")?.name).toBe("Ada");
    engine.stageCandidate({}, { data: items(["Lin"]) });
    expect(engine.candidate.rowByKey("0")?.name).toBe("Lin");
    expect(engine.candidate.rowByKey("1")).toBeUndefined();
    expect(engine.rowByKey("1")?.name).toBe("Grace");
  });
});

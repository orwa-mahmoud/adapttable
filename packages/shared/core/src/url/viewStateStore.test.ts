import { afterEach, describe, expect, it, vi } from "vitest";

import { resetDevWarnings } from "../utils/devWarn";
import { createHistoryAdapter, createMemoryAdapter } from "./historyAdapter";
import type { UrlStateAdapter } from "./urlStateAdapter";
import { groupCollapseSlice } from "./viewStateSlices";
import {
  createTableViewStore,
  createUrlSliceStore,
  type TableViewStateConfig,
  type UrlSliceSpec,
} from "./viewStateStore";

afterEach(() => {
  resetDevWarnings();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function tableStore(
  search = "",
  config: TableViewStateConfig = {},
  urlKey?: string
) {
  const adapter = createMemoryAdapter(search);
  const store = createTableViewStore({ adapter, urlKey }, config);
  return { adapter, store };
}

describe("createTableViewStore — infinite mode", () => {
  it("ignores page and limit in the URL and uses the developer's load size", () => {
    const { store } = tableStore("page=4&limit=100&q=ada", {
      defaults: { limit: 30 },
      paginationMode: "infinite",
    });
    expect(store.getSnapshot()).toMatchObject({
      page: 1,
      limit: 30,
      search: "ada",
    });
  });

  it("writes neither page nor limit while the list grows", () => {
    const { adapter, store } = tableStore("", {
      defaults: { limit: 30 },
      paginationMode: "infinite",
    });
    store.setPage(3);
    expect(store.getSnapshot()).toMatchObject({ page: 3, limit: 30 });
    store.setSearch("ada");
    const params = new URLSearchParams(adapter.getSearch());
    expect(params.get("q")).toBe("ada");
    expect(params.has("page")).toBe(false);
    expect(params.has("limit")).toBe(false);
  });

  it("keeps the loaded page when another param changes, and resets it for a new view", () => {
    const { adapter, store } = tableStore("", {
      defaults: { limit: 30 },
      paginationMode: "infinite",
    });
    store.setPage(3);
    adapter.setSearch("other.page=2");
    expect(store.getSnapshot()).toMatchObject({ page: 3, limit: 30 });
    adapter.setSearch("q=ada");
    expect(store.getSnapshot()).toMatchObject({
      page: 1,
      limit: 30,
      search: "ada",
    });
  });

  it("keeps the loaded page under a list filter and a filter tree", () => {
    const { adapter, store } = tableStore("", {
      paginationMode: "infinite",
      arrayExtraKeys: ["status"],
      numberExtraKeys: ["min"],
    });
    const tree = {
      combinator: "or" as const,
      conditions: [{ key: "team", op: "in", value: ["a", "b"] }],
    };
    store.setExtras({ status: ["open", "late"], min: 5 });
    store.setFilterTree(tree);
    store.setPage(3);
    const before = store.getSnapshot();
    adapter.setSearch(`${adapter.getSearch()}&other.page=2`);
    // Read before and after the store takes the URL in.
    expect(store.getSnapshot().page).toBe(3);
    store.subscribe(() => undefined);
    expect(store.getSnapshot()).toMatchObject({ page: 3, filterTree: tree });
    expect(store.getSnapshot().extra).toBe(before.extra);

    const params = new URLSearchParams(adapter.getSearch());
    params.set("f_status", "open");
    adapter.setSearch(params.toString());
    expect(store.getSnapshot()).toMatchObject({
      page: 1,
      extra: { status: ["open"], min: 5 },
    });
  });

  it("keeps page and limit in the URL in paged mode", () => {
    const { adapter, store } = tableStore("", {
      defaults: { limit: 30 },
      paginationMode: "paged",
    });
    store.setPage(3);
    store.setLimit(50);
    expect(new URLSearchParams(adapter.getSearch()).get("limit")).toBe("50");
    expect(store.getSnapshot()).toMatchObject({ page: 1, limit: 50 });
    store.setPage(2);
    expect(new URLSearchParams(adapter.getSearch()).get("page")).toBe("2");
  });
});

describe("createTableViewStore — reading", () => {
  it("reads every piece of the query state", () => {
    const { store } = tableStore(
      "page=3&limit=50&q=%20ada%20&sortBy=name&sortDir=desc&groupBy=team&f_status=Active"
    );
    expect(store.getSnapshot()).toEqual({
      page: 3,
      limit: 50,
      defaultLimit: 25,
      search: "ada",
      sortLevels: [{ key: "name", dir: "desc" }],
      groupBy: ["team"],
      groupAggregateOverrides: {},
      extra: { status: "Active" },
      filterTree: undefined,
    });
  });

  it("applies defaults while the URL is silent, and cleared markers override them", () => {
    const defaults = {
      page: 2,
      limit: 10,
      search: "seed",
      sortLevels: [{ key: "age", dir: "asc" as const }],
      groupBy: ["team"],
      extra: { status: "Active", tier: "gold" },
    };
    const silent = tableStore("", { defaults }).store.getSnapshot();
    expect(silent).toMatchObject({
      page: 2,
      limit: 10,
      defaultLimit: 10,
      search: "seed",
      sortLevels: [{ key: "age", dir: "asc" }],
      groupBy: ["team"],
      extra: { status: "Active", tier: "gold" },
    });
    const cleared = tableStore("q=&sortBy=&groupBy=&f_status=", {
      defaults,
    }).store.getSnapshot();
    expect(cleared).toMatchObject({
      search: "",
      sortLevels: [],
      groupBy: [],
      extra: { tier: "gold" },
    });
  });

  it("opens a link that holds one sorted column sorted, whatever the default", () => {
    const defaults = { sortLevels: [{ key: "age", dir: "desc" as const }] };
    expect(
      tableStore("sortBy=name&sortDir=desc", {
        defaults,
      }).store.getSnapshot().sortLevels
    ).toEqual([{ key: "name", dir: "desc" }]);
    expect(
      tableStore("sortBy=name", { defaults }).store.getSnapshot().sortLevels
    ).toEqual([{ key: "name", dir: "asc" }]);
  });

  it("parses the configured number and array extra keys", () => {
    const numberExtraKeys = ["age"];
    const arrayExtraKeys = ["tags"];
    const { store } = tableStore("f_age=41&f_tags=a,b", {
      numberExtraKeys,
      arrayExtraKeys,
    });
    expect(store.getSnapshot().extra).toEqual({ age: 41, tags: ["a", "b"] });
  });

  it("reads only its own namespace", () => {
    const { store } = tableStore("left.page=4&page=9", {}, "left");
    expect(store.getSnapshot().page).toBe(4);
  });
});

describe("createTableViewStore — snapshots", () => {
  it("returns the same snapshot until the URL changes", () => {
    const { adapter, store } = tableStore("page=2");
    const first = store.getSnapshot();
    expect(store.getSnapshot()).toBe(first);
    adapter.setSearch("page=3");
    expect(store.getSnapshot()).not.toBe(first);
    expect(store.getSnapshot().page).toBe(3);
  });

  it("keeps the snapshot for an equal configuration and rebuilds it for a changed one", () => {
    const extra = { status: "Active" };
    const written = () => ({
      extra,
      limit: 10,
      sortLevels: [{ key: "name", dir: "asc" as const }],
    });
    const { store } = tableStore("", { defaults: written() });
    const first = store.getSnapshot();
    store.configure({ defaults: written() });
    expect(store.getSnapshot()).toBe(first);

    store.configure({ defaults: { extra, limit: 20 } });
    const second = store.getSnapshot();
    expect(second).not.toBe(first);
    expect(second.limit).toBe(20);
    // The bag's inputs did not change, so it keeps its identity.
    expect(second.extra).toBe(first.extra);
  });

  it("reads a new configuration at once and tells no reader about it", () => {
    const { store } = tableStore("", { defaults: { limit: 10 } });
    const heard = vi.fn();
    store.subscribe(heard);

    store.configure({
      defaults: { limit: 20, sortLevels: [{ key: "name", dir: "asc" }] },
    });

    expect(heard).not.toHaveBeenCalled();
    expect(store.getSnapshot()).toMatchObject({
      limit: 20,
      sortLevels: [{ key: "name", dir: "asc" }],
    });
    // The next action works from the new defaults: clearing the defaulted
    // sort keeps it cleared.
    store.setSortLevels([]);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot().sortLevels).toEqual([]);
  });

  it("serves the hydration search on the server, empty by default", () => {
    const adapter = createMemoryAdapter("page=5");
    expect(createTableViewStore({ adapter }).getServerSnapshot().page).toBe(1);
    const explicit = createTableViewStore({
      adapter,
      serverSearch: () => "page=7",
    });
    expect(explicit.getServerSnapshot().page).toBe(7);
    expect(explicit.getServerSnapshot()).toBe(explicit.getServerSnapshot());
  });

  it("tells subscribers when the URL changes", () => {
    const { adapter, store } = tableStore();
    const listener = vi.fn();
    const release = store.subscribe(listener);
    adapter.setSearch("page=2");
    expect(listener).toHaveBeenCalledTimes(1);
    release();
    adapter.setSearch("page=3");
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("createTableViewStore — mutators", () => {
  it("sets the page, resetting to a marker only when a later default would resurface", () => {
    const { adapter, store } = tableStore("page=4");
    store.setPage(6);
    expect(adapter.getSearch()).toBe("page=6&atv=1");
    store.setPage(1);
    expect(adapter.getSearch()).toBe("atv=1");

    const defaulted = tableStore("page=4", { defaults: { page: 3 } });
    defaulted.store.setPage(0);
    expect(defaulted.adapter.getSearch()).toBe("page=1&atv=1");
  });

  it("clamps the limit, drops a limit equal to the default, and resets the page", () => {
    const { adapter, store } = tableStore("page=3");
    store.setLimit(10_000);
    expect(adapter.getSearch()).toBe("limit=500&atv=1");
    store.setLimit(0.2);
    expect(adapter.getSearch()).toBe("limit=1&atv=1");
    store.setLimit(25);
    expect(adapter.getSearch()).toBe("atv=1");
  });

  it("trims the search and records clearing a defaulted one", () => {
    const { adapter, store } = tableStore();
    store.setSearch("  ada ");
    expect(adapter.getSearch()).toBe("q=ada&atv=1");
    store.setSearch("  ");
    expect(adapter.getSearch()).toBe("atv=1");

    const defaulted = tableStore("", { defaults: { search: "seed" } });
    defaulted.store.setSearch("");
    expect(defaulted.adapter.getSearch()).toBe("q=&atv=1");
  });

  it("sets and clears the sort, over the pair a link may hold", () => {
    const { adapter, store } = tableStore("sortBy=name&sortDir=asc");
    store.setSortLevels([{ key: "age", dir: "desc" }]);
    expect(adapter.getSearch()).toBe("sort=age%3Adesc&atv=1");
    store.setSortLevels([{ key: "name", dir: "asc" }]);
    expect(adapter.getSearch()).toBe("sort=name%3Aasc&atv=1");
    store.setSortLevels([]);
    expect(adapter.getSearch()).toBe("atv=1");

    const defaulted = tableStore("", {
      defaults: { sortLevels: [{ key: "age", dir: "asc" }] },
    });
    defaulted.store.setSortLevels([]);
    expect(defaulted.adapter.getSearch()).toBe("sort=&atv=1");
  });

  it("sets, clears and initializes grouping", () => {
    const { adapter, store } = tableStore();
    store.initializeGroupBy(["team"]);
    expect(adapter.getSearch()).toBe("groupBy=team&atv=1");
    store.initializeGroupBy(["region"]);
    expect(adapter.getSearch()).toBe("groupBy=team&atv=1");
    store.setGroupBy([]);
    expect(adapter.getSearch()).toBe("groupBy=&atv=1");
    const remounted = tableStore(adapter.getSearch());
    remounted.store.initializeGroupBy(["team"]);
    expect(remounted.store.getSnapshot().groupBy).toEqual([]);
    expect(remounted.adapter.getSearch()).toBe("groupBy=&atv=1");
    store.setGroupBy(["region"]);
    expect(store.getSnapshot().groupBy).toEqual(["region"]);

    const defaulted = tableStore("", { defaults: { groupBy: ["team"] } });
    defaulted.store.setGroupBy([]);
    expect(defaulted.adapter.getSearch()).toBe("groupBy=&atv=1");
  });

  it("round-trips a grouping key that holds a comma", () => {
    const { adapter, store } = tableStore();
    store.setGroupBy(["city, state", "team"]);
    const reopened = tableStore(adapter.getSearch());
    expect(reopened.store.getSnapshot().groupBy).toEqual([
      "city, state",
      "team",
    ]);
    expect(
      tableStore("groupBy=team,region").store.getSnapshot().groupBy
    ).toEqual(["team", "region"]);
  });

  it("writes and removes group aggregate overrides", () => {
    const { adapter, store } = tableStore();
    store.setGroupAggregateOverrides({ budget: "sum" });
    expect(store.getSnapshot().groupAggregateOverrides).toEqual({
      budget: "sum",
    });
    store.setGroupAggregateOverrides({});
    expect(adapter.getSearch()).toBe("atv=1");
  });

  it("adds a column to the sort, flips it and takes it off", () => {
    const { store } = tableStore("sortBy=name&sortDir=desc");
    store.toggleSortLevel("age");
    expect(store.getSnapshot()).toMatchObject({
      sortLevels: [
        { key: "name", dir: "desc" },
        { key: "age", dir: "asc" },
      ],
    });
    store.toggleSortLevel("age");
    expect(store.getSnapshot().sortLevels[1]).toEqual({
      key: "age",
      dir: "desc",
    });
    store.toggleSortLevel("age");
    expect(store.getSnapshot().sortLevels).toEqual([
      { key: "name", dir: "desc" },
    ]);
  });

  it("clears a sort toggled away", () => {
    const plain = tableStore("sortBy=name&sortDir=desc");
    plain.store.toggleSortLevel("name");
    expect(plain.adapter.getSearch()).toBe("atv=1");

    const defaulted = tableStore("", {
      defaults: { sortLevels: [{ key: "name", dir: "asc" }] },
    });
    defaulted.store.toggleSortLevel("name");
    expect(defaulted.store.getSnapshot().sortLevels).toEqual([
      { key: "name", dir: "desc" },
    ]);
    defaulted.store.toggleSortLevel("name");
    expect(defaulted.store.getSnapshot()).toMatchObject({
      sortLevels: [],
    });
    expect(defaulted.adapter.getSearch()).toBe("sort=&atv=1");
  });

  it("writes extra filters over the effective bag and marks cleared defaults", () => {
    const { adapter, store } = tableStore("", {
      defaults: { extra: { status: "Active" } },
    });
    store.setExtra("tier", "gold");
    expect(store.getSnapshot().extra).toEqual({
      status: "Active",
      tier: "gold",
    });
    store.setExtras({ status: "", region: "EU" });
    expect(adapter.getSearch()).toBe("atv=1&f_tier=gold&f_region=EU&f_status=");
    store.clearExtras();
    expect(adapter.getSearch()).toBe("atv=1&f_status=");
  });

  it("writes and removes the filter tree", () => {
    const tree = {
      combinator: "or" as const,
      conditions: [{ key: "status", op: "eq", value: "Active" }],
    };
    const { adapter, store } = tableStore();
    store.setFilterTree(tree);
    expect(store.getSnapshot().filterTree).toEqual(tree);
    store.setFilterTree(undefined);
    expect(adapter.getSearch()).toBe("atv=1");
  });

  it("clears everything, leaving markers for defaulted keys", () => {
    const { adapter, store } = tableStore(
      "page=3&q=ada&sort=name:asc&sortBy=age&sortDir=desc&groupBy=team&groupAgg=budget:sum&f_tier=gold&ft=x",
      {
        defaults: {
          search: "s",
          sortLevels: [{ key: "age", dir: "asc" }],
          groupBy: ["team"],
          extra: { status: "Active" },
        },
      }
    );
    store.clearAll();
    expect(adapter.getSearch()).toBe("q=&sort=&groupBy=&f_status=&atv=1");

    const plain = tableStore("page=3&q=ada&sortBy=age&groupBy=team");
    plain.store.clearAll();
    expect(plain.adapter.getSearch()).toBe("atv=1");
  });

  it("writes inside its own namespace", () => {
    const { adapter, store } = tableStore("page=9", {}, "left");
    store.setPage(2);
    expect(adapter.getSearch()).toBe("page=9&left.page=2&left.atv=1");
  });
});

describe("createTableViewStore — namespaces", () => {
  it("warns when two tables claim one namespace on one adapter, until one releases", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const adapter = createMemoryAdapter();
    const first = createTableViewStore({ adapter });
    const second = createTableViewStore({ adapter });
    const releaseFirst = first.claimNamespace();
    expect(warn).not.toHaveBeenCalled();
    const releaseSecond = second.claimNamespace();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('two tables share the URL namespace "(bare)"')
    );
    releaseSecond();
    releaseFirst();

    const named = createTableViewStore({ adapter, urlKey: "left" });
    named.claimNamespace();
    named.claimNamespace();
    expect(warn).toHaveBeenLastCalledWith(
      expect.stringContaining('namespace "left."')
    );
  });
});

describe("createUrlSliceStore", () => {
  // `page` stands in for a slice param: the store writes only params the
  // table owns.
  const counter: UrlSliceSpec<number, { readonly fallback?: number }> = {
    read: (params, ns, config) =>
      Number(params.get(`${ns}page`) ?? config.fallback ?? 0),
    write: (params, value, ns) => params.set(`${ns}page`, String(value)),
  };

  it("reads the slice with its configuration, caching the value", () => {
    const adapter = createMemoryAdapter("");
    const store = createUrlSliceStore({ adapter }, counter, { fallback: 3 });
    expect(store.getSnapshot()).toBe(3);
    store.configure({ fallback: 3 });
    expect(store.getSnapshot()).toBe(3);
    store.configure({ fallback: 4 });
    expect(store.getSnapshot()).toBe(4);
  });

  it("writes an immediate slice at once", () => {
    const adapter = createMemoryAdapter("");
    const store = createUrlSliceStore({ adapter, urlKey: "t" }, counter, {});
    store.set(7);
    expect(adapter.getSearch()).toBe("t.page=7&t.atv=1");
    expect(store.getSnapshot()).toBe(7);
  });

  it("reads a debounced value back at once and writes it when the reader pauses", () => {
    vi.useFakeTimers();
    const adapter = createMemoryAdapter("");
    const store = createUrlSliceStore(
      { adapter, serverSearch: () => "page=2" },
      { ...counter, writeDebounceMs: 150 },
      {}
    );
    const listener = vi.fn();
    const release = store.subscribe(listener);
    expect(store.getServerSnapshot()).toBe(2);

    store.set(5);
    store.set(6);
    expect(store.getSnapshot()).toBe(6);
    expect(store.getServerSnapshot()).toBe(6);
    expect(adapter.getSearch()).toBe("");
    expect(listener).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(150);
    expect(adapter.getSearch()).toBe("page=6&atv=1");
    expect(store.getSnapshot()).toBe(6);
    release();
  });

  describe("a table removed before its debounced value was written", () => {
    const waiting = (adapter: UrlStateAdapter) => {
      vi.useFakeTimers();
      const store = createUrlSliceStore(
        { adapter },
        { ...counter, writeDebounceMs: 150 },
        {}
      );
      store.set(9);
      return store;
    };
    afterEach(() => {
      window.history.replaceState(null, "", "/");
    });

    it("writes nothing onto the page the reader moved to", () => {
      window.history.replaceState(null, "", "/orders");
      const adapter = createHistoryAdapter();
      const setSearch = vi.spyOn(adapter, "setSearch");
      const store = waiting(adapter);
      window.history.pushState(null, "", "/people?tab=1");
      store.flush();
      vi.advanceTimersByTime(150);
      expect(setSearch).not.toHaveBeenCalled();
      expect(window.location.search).toBe("?tab=1");
    });

    it("writes it while the page is the same", () => {
      window.history.replaceState(null, "", "/orders");
      waiting(createHistoryAdapter()).flush();
      expect(window.location.search).toBe("?page=9&atv=1");
    });

    it("writes it to memory, which is no page's address", () => {
      window.history.replaceState(null, "", "/orders");
      const adapter = createMemoryAdapter();
      const store = waiting(adapter);
      window.history.pushState(null, "", "/people");
      store.flush();
      expect(adapter.getSearch()).toBe("page=9&atv=1");
    });
  });

  describe("a value the URL has no room for", () => {
    const groups = Array.from({ length: 900 }, (_, i) => `group-${i}`);
    const collapse = (search = "") => {
      const warn = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      const adapter = createMemoryAdapter(search);
      const store = createUrlSliceStore({ adapter }, groupCollapseSlice, {});
      const listener = vi.fn();
      store.subscribe(listener);
      return { adapter, store, listener, warn };
    };

    it("stays the slice's own, with a development warning", () => {
      const { adapter, store, listener, warn } = collapse("groupClosed=a");
      store.set(groups);
      expect(store.getSnapshot()).toEqual(groups);
      expect(store.getSnapshot()).toBe(store.getSnapshot());
      expect(listener).toHaveBeenCalled();
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("no room in the URL")
      );
      // The rest of the URL moves on without it.
      adapter.setSearch(`${adapter.getSearch()}&page=2`);
      expect(store.getSnapshot()).toEqual(groups);
    });

    it("gives way to the next change and to a URL that carries another", () => {
      const first = collapse();
      first.store.set(groups);
      first.store.set(["a"]);
      expect(first.store.getSnapshot()).toEqual(["a"]);
      expect(first.adapter.getSearch()).toContain("groupClosed=a");

      const second = collapse();
      second.store.set(groups);
      second.adapter.setSearch("groupClosed=b");
      expect(second.store.getSnapshot()).toEqual(["b"]);
      second.store.set([]);
      expect(second.store.getSnapshot()).toEqual([]);
    });

    it("tells a debounced slice's readers once it is written", () => {
      vi.useFakeTimers();
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const adapter = createMemoryAdapter("");
      const store = createUrlSliceStore(
        { adapter },
        { ...groupCollapseSlice, writeDebounceMs: 150 },
        {}
      );
      store.set(groups);
      vi.advanceTimersByTime(150);
      expect(store.getSnapshot()).toEqual(groups);
    });
  });

  it("flushes a value still waiting on its debounce, and nothing otherwise", () => {
    vi.useFakeTimers();
    const adapter = createMemoryAdapter("");
    const setSearch = vi.spyOn(adapter, "setSearch");
    const store = createUrlSliceStore(
      { adapter },
      { ...counter, writeDebounceMs: 150 },
      {}
    );
    store.flush();
    expect(setSearch).not.toHaveBeenCalled();

    store.set(9);
    store.flush();
    expect(adapter.getSearch()).toBe("page=9&atv=1");
    vi.advanceTimersByTime(150);
    expect(setSearch).toHaveBeenCalledTimes(1);
  });
});

describe("createTableViewStore — a filter the URL has no room for", () => {
  const people = Array.from({ length: 900 }, (_, i) => `person-${i}`);
  const filtered = (search = "") => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const mounted = tableStore(search, { arrayExtraKeys: ["person"] });
    mounted.store.subscribe(vi.fn());
    mounted.store.setExtra("person", people);
    return { ...mounted, warn };
  };

  it.each(["", "q=ada&atv=1", "f_person=person-1&atv=1"])(
    "stays on screen over the URL %j, with a development warning",
    (search) => {
      const { store, warn } = filtered(search);
      expect(store.getSnapshot().extra.person).toEqual(people);
      expect(store.getSnapshot()).toBe(store.getSnapshot());
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("no room in the URL")
      );
    }
  );

  it("outlives another table's change and one of the table's own slices", () => {
    const { adapter, store } = filtered();
    adapter.setSearch(`${adapter.getSearch()}&other.q=ada`);
    adapter.setSearch(`${adapter.getSearch()}&colHide=email`);
    expect(store.getSnapshot().extra.person).toEqual(people);
  });

  it("is never left out of a link that holds the changes after it", () => {
    const { adapter, store } = filtered("f_person=person-1&atv=1");
    store.setSortLevels([{ key: "name", dir: "asc" }]);
    expect(store.getSnapshot()).toMatchObject({
      sortLevels: [{ key: "name", dir: "asc" }],
    });
    expect(store.getSnapshot().extra.person).toEqual(people);
    expect(adapter.getSearch()).not.toContain("sort");

    store.setExtra("person", ["person-2"]);
    const params = new URLSearchParams(adapter.getSearch());
    expect(params.get("f_person")).toBe("person-2");
    expect(params.get("sort")).toBe("name:asc");
  });

  it("gives way to a URL that says something else", () => {
    const { adapter, store } = filtered();
    adapter.setSearch("f_person=person-3");
    expect(store.getSnapshot().extra.person).toEqual(["person-3"]);
  });
});

it("reads a filter named like a key every object has as its own", () => {
  const { store } = tableStore("f_constructor=&f_toString=x");
  expect(Object.entries(store.getSnapshot().extra)).toEqual([
    ["toString", "x"],
  ]);
});

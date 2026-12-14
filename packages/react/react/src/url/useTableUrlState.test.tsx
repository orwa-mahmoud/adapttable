// The module that defines `isBrowser`, so a spy reaches every reader of it.
import { resetDevWarnings } from "@adapttable/core/binding";
import * as env from "@adapttable/core/utils/env";
import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createMemoryAdapter } from "./adapter";
import { useTableUrlState } from "./useTableUrlState";

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

function renderWith(
  initial = "",
  extra?: Parameters<typeof useTableUrlState>[0]
) {
  const adapter = createMemoryAdapter(initial);
  const view = renderHook(() =>
    useTableUrlState({ urlAdapter: adapter, ...extra })
  );
  return { adapter, ...view };
}

describe("useTableUrlState", () => {
  it("reads the initial search via the server snapshot during SSR", () => {
    const adapter = createMemoryAdapter("page=4");
    function Probe() {
      const { page } = useTableUrlState({ urlAdapter: adapter });
      return <span>{`page-${page}`}</span>;
    }
    // Server rendering exercises the getServerSnapshot path, which reads the
    // adapter's current search synchronously.
    expect(renderToString(<Probe />)).toContain("page-4");
  });

  it("reads page / limit / search / sort from the URL", () => {
    const { result } = renderWith(
      "page=2&limit=50&q=foo&sortBy=name&sortDir=desc"
    );
    expect(result.current.page).toBe(2);
    expect(result.current.limit).toBe(50);
    expect(result.current.search).toBe("foo");
    expect(result.current.sortBy).toBe("name");
    expect(result.current.sortDir).toBe("desc");
  });

  it("round-trips group aggregate overrides and clears them with the view", () => {
    const { result, adapter } = renderWith(
      "groupBy=team&groupAgg=budget%3Asum%2Cperson%3Anone"
    );
    expect(result.current.groupAggregateOverrides).toEqual({
      budget: "sum",
      person: "none",
    });

    act(() =>
      result.current.setGroupAggregateOverrides?.({
        budget: "avg",
        score: "max",
      })
    );
    expect(adapter.getSearch()).toContain(
      "groupAgg=budget%3Aavg%2Cscore%3Amax"
    );
    act(() => result.current.clearAll());
    expect(result.current.groupAggregateOverrides).toEqual({});
    expect(adapter.getSearch()).not.toContain("groupAgg");
  });

  it("initializes grouping only when the URL is silent", () => {
    const absent = renderWith("");
    act(() => absent.result.current.initializeGroupBy?.(["team", "status"]));
    expect(absent.result.current.groupBy).toEqual(["team", "status"]);

    const cleared = renderWith("groupBy=");
    act(() => cleared.result.current.initializeGroupBy?.(["team", "status"]));
    expect(cleared.result.current.groupBy).toEqual([]);
    expect(cleared.adapter.getSearch()).toContain("groupBy=");
  });

  it("uses the first duplicate value consistently", () => {
    const { result } = renderWith(
      "page=2&page=9&q=first&q=second&f_team=Core&f_team=Other"
    );
    expect(result.current.page).toBe(2);
    expect(result.current.search).toBe("first");
    expect(result.current.extra.team).toBe("Core");
  });

  it("recovers one unsupported namespace without touching another table", () => {
    const adapter = createMemoryAdapter(
      "left.atv=99&left.q=bad&right.atv=1&right.q=good&app=keep"
    );
    const { result } = renderHook(() => ({
      left: useTableUrlState({ urlAdapter: adapter, urlKey: "left" }),
      right: useTableUrlState({ urlAdapter: adapter, urlKey: "right" }),
    }));

    expect(result.current.left.search).toBe("");
    expect(result.current.right.search).toBe("good");

    act(() => result.current.left.setSearch("fixed"));
    const params = new URLSearchParams(adapter.getSearch());
    expect(params.get("left.atv")).toBe("1");
    expect(params.get("left.q")).toBe("fixed");
    expect(params.get("right.q")).toBe("good");
    expect(params.get("app")).toBe("keep");
  });

  it("treats a malformed marker as unsupported state", () => {
    const { result } = renderWith("atv=banana&page=8&q=bad");
    expect(result.current.page).toBe(1);
    expect(result.current.search).toBe("");
  });

  it("applies defaults when the URL is empty", () => {
    const { result } = renderWith("", {
      defaults: { limit: 10, sortBy: "createdAt", sortDir: "asc" },
    });
    expect(result.current.limit).toBe(10);
    expect(result.current.sortBy).toBe("createdAt");
    expect(result.current.sortDir).toBe("asc");
  });

  it("defaults.sortBy alone sorts ascending (no broken tri-state)", () => {
    const { result } = renderWith("", { defaults: { sortBy: "name" } });
    expect(result.current.sortBy).toBe("name");
    expect(result.current.sortDir).toBe("asc");
  });

  it("applies default extra filters and lets URL values override them", () => {
    const withDefaults = renderWith("", {
      defaults: { extra: { status: "Active", team: ["Core"] } },
      arrayExtraKeys: ["team"],
    });
    expect(withDefaults.result.current.extra).toEqual({
      status: "Active",
      team: ["Core"],
    });

    const overridden = renderWith("f_status=Archived&f_team=Platform", {
      defaults: { extra: { status: "Active", team: ["Core"] } },
      arrayExtraKeys: ["team"],
    });
    expect(overridden.result.current.extra).toEqual({
      status: "Archived",
      team: ["Platform"],
    });
  });

  it("setPage writes >1 and drops the param at 1", () => {
    const { result, adapter } = renderWith();
    act(() => result.current.setPage(3));
    expect(adapter.getSearch()).toBe("page=3&atv=1");
    act(() => result.current.setPage(1));
    expect(adapter.getSearch()).toBe("atv=1");
  });

  it("setLimit resets page and drops the param at the default", () => {
    const { result, adapter } = renderWith("page=4");
    expect(result.current.defaultLimit).toBe(25);
    act(() => result.current.setLimit(50));
    expect(adapter.getSearch()).toBe("limit=50&atv=1");
    expect(result.current.defaultLimit).toBe(25);
    act(() => result.current.setLimit(25));
    expect(adapter.getSearch()).toBe("atv=1");
  });

  it("setSearch writes q, trims, resets page, and clears when blank", () => {
    const { result, adapter } = renderWith("page=2");
    act(() => result.current.setSearch("  hi  "));
    expect(adapter.getSearch()).toBe("q=hi&atv=1");
    act(() => result.current.setSearch(""));
    expect(adapter.getSearch()).toBe("atv=1");
  });

  it("setSort writes both keys and clears them with undefined", () => {
    const { result, adapter } = renderWith();
    act(() => result.current.setSort("name", "desc"));
    expect(adapter.getSearch()).toContain("sortBy=name");
    expect(adapter.getSearch()).toContain("sortDir=desc");
    act(() => result.current.setSort(undefined));
    expect(adapter.getSearch()).toBe("atv=1");
  });

  it("setSort defaults the direction to asc", () => {
    const { result, adapter } = renderWith();
    act(() => result.current.setSort("name"));
    expect(adapter.getSearch()).toContain("sortDir=asc");
  });

  it("setExtra / setExtras round-trip and clearAll wipes state", () => {
    const { result, adapter } = renderWith("keep=me", {
      arrayExtraKeys: ["tags"],
    });
    act(() => result.current.setExtra("status", "Active"));
    expect(adapter.getSearch()).toContain("f_status=Active");
    act(() => result.current.setExtras({ tags: ["a", "b"] }));
    expect(adapter.getSearch()).toContain("f_tags=a%2Cb");
    act(() => result.current.clearAll());
    expect(adapter.getSearch()).toBe("keep=me&atv=1");
  });

  it("setExtra(undefined) removes a filter", () => {
    const { result, adapter } = renderWith("f_status=Active");
    act(() => result.current.setExtra("status", undefined));
    expect(adapter.getSearch()).toBe("atv=1");
  });

  it("urlSync: false keeps state local and never touches the URL", () => {
    window.history.replaceState(null, "", "/?page=9");
    const { result } = renderHook(() => useTableUrlState({ urlSync: false }));
    expect(result.current.page).toBe(1);
    act(() => result.current.setPage(4));
    expect(result.current.page).toBe(4);
    expect(window.location.search).toBe("?page=9");
  });

  it("defaults to the history adapter when enabled and no adapter is given", () => {
    window.history.replaceState(null, "", "/?page=7");
    const { result } = renderHook(() => useTableUrlState());
    expect(result.current.page).toBe(7);
    act(() => result.current.setPage(2));
    expect(window.location.search).toBe("?page=2&atv=1");
  });

  it("uses the memory adapter when enabled but not in a browser (SSR)", () => {
    const spy = vi.spyOn(env, "isBrowser").mockReturnValue(false);
    try {
      window.history.replaceState(null, "", "/?page=8");
      // Enabled + no adapter, but isBrowser() is false → falls through to the
      // per-hook memory adapter instead of the history adapter, so the URL is
      // ignored and never mutated.
      const { result } = renderHook(() => useTableUrlState());
      expect(result.current.page).toBe(1);
      act(() => result.current.setPage(5));
      expect(result.current.page).toBe(5);
      expect(window.location.search).toBe("?page=8");
    } finally {
      spy.mockRestore();
    }
  });

  describe("SSR server snapshot", () => {
    it("hydrates from an empty snapshot with the default adapter", () => {
      // The server rendered from an empty memory store; hydration must agree
      // (the live URL applies right after hydration instead of mismatching).
      window.history.replaceState(null, "", "/?page=4");
      function Probe() {
        const { page } = useTableUrlState();
        return <span>{`page-${page}`}</span>;
      }
      expect(renderToString(<Probe />)).toContain("page-1");
    });
  });

  describe("duplicate urlKey detection", () => {
    it("warns when two tables share one adapter without distinct urlKeys", () => {
      const warn = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      const adapter = createMemoryAdapter("");
      renderHook(() => {
        useTableUrlState({ urlAdapter: adapter });
        useTableUrlState({ urlAdapter: adapter });
      });
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("share the URL namespace")
      );
      resetDevWarnings();
      vi.restoreAllMocks();
    });

    it("stays silent when each table has its own urlKey", () => {
      const warn = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      const adapter = createMemoryAdapter("");
      renderHook(() => {
        useTableUrlState({ urlAdapter: adapter, urlKey: "left" });
        useTableUrlState({ urlAdapter: adapter, urlKey: "right" });
      });
      expect(warn).not.toHaveBeenCalled();
      vi.restoreAllMocks();
    });

    // A table mounts both data tiers on one adapter and disables the inactive
    // one. While `urlSync: false` was ignored for an explicit adapter, both
    // tiers claimed the same namespace and every single table warned about
    // itself — the warning could not be silenced by any prop.
    it("stays silent when a disabled second hook shares the adapter", () => {
      const warn = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      const adapter = createMemoryAdapter("");
      renderHook(() => {
        useTableUrlState({ urlAdapter: adapter });
        useTableUrlState({ urlAdapter: adapter, urlSync: false });
      });
      expect(warn).not.toHaveBeenCalled();
      vi.restoreAllMocks();
    });

    it("still warns when both sharers are actually syncing", () => {
      const warn = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      const adapter = createMemoryAdapter("");
      renderHook(() => {
        useTableUrlState({ urlAdapter: adapter, urlSync: true });
        useTableUrlState({ urlAdapter: adapter, urlSync: true });
      });
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("share the URL namespace")
      );
      resetDevWarnings();
      vi.restoreAllMocks();
    });
  });

  describe("urlKey namespacing", () => {
    it("reads only its own namespaced params, ignoring the bare keys", () => {
      const { result } = renderWith(
        "left.page=2&left.q=foo&left.sortBy=name&left.sortDir=desc&left.f_team=Core&q=other&page=9",
        { urlKey: "left", arrayExtraKeys: ["team"] }
      );
      expect(result.current.page).toBe(2);
      expect(result.current.search).toBe("foo");
      expect(result.current.sortBy).toBe("name");
      expect(result.current.sortDir).toBe("desc");
      expect(result.current.extra).toEqual({ team: ["Core"] });
    });

    it("writes namespaced params and never clobbers another table's keys", () => {
      const { result, adapter } = renderWith("right.q=keep&right.f_team=Data", {
        urlKey: "left",
        arrayExtraKeys: ["team"],
      });
      act(() => result.current.setSearch("hi"));
      act(() => result.current.setSort("name", "asc"));
      act(() => result.current.setExtra("team", ["Core"]));
      // Page last — setSort/setExtra reset it, mirroring the real flow.
      act(() => result.current.setPage(3));
      const url = adapter.getSearch();
      expect(url).toContain("left.q=hi");
      expect(url).toContain("left.page=3");
      expect(url).toContain("left.sortBy=name");
      expect(url).toContain("left.f_team=Core");
      // The other table's params survive untouched.
      expect(url).toContain("right.q=keep");
      expect(url).toContain("right.f_team=Data");
    });

    it("clearAll only wipes its own namespace", () => {
      const { result, adapter } = renderWith(
        "left.q=foo&left.f_team=Core&right.q=bar",
        { urlKey: "left", arrayExtraKeys: ["team"] }
      );
      act(() => result.current.clearAll());
      expect(adapter.getSearch()).toBe("right.q=bar&left.atv=1");
    });
  });

  describe("clearing defaulted state (explicit-clear markers)", () => {
    it("clearing a defaulted search sticks instead of resurrecting it", () => {
      const { result } = renderWith("", { defaults: { search: "ada" } });
      expect(result.current.search).toBe("ada");
      act(() => result.current.setSearch(""));
      expect(result.current.search).toBe("");
    });

    it("clearing a defaulted sort sticks instead of resurrecting it", () => {
      const { result } = renderWith("", {
        defaults: { sortBy: "name", sortDir: "desc" },
      });
      act(() => result.current.setSort(undefined));
      expect(result.current.sortBy).toBeUndefined();
      expect(result.current.sortDir).toBeUndefined();
    });

    it("removing a defaulted extra filter sticks (chip ✕ stays removed)", () => {
      const { result } = renderWith("", {
        defaults: { extra: { status: "Active" } },
      });
      expect(result.current.extra).toEqual({ status: "Active" });
      act(() => result.current.setExtra("status", ""));
      expect(result.current.extra).toEqual({});
    });

    it("setExtra on another key keeps an untouched default alive", () => {
      const { result } = renderWith("", {
        defaults: { extra: { status: "Active" } },
      });
      act(() => result.current.setExtra("team", "Core"));
      expect(result.current.extra).toEqual({ status: "Active", team: "Core" });
    });

    it("clearAll clears defaulted search/sort/extra for good", () => {
      const { result } = renderWith("", {
        defaults: { search: "ada", sortBy: "name", extra: { team: "Core" } },
      });
      act(() => result.current.clearAll());
      expect(result.current.search).toBe("");
      expect(result.current.sortBy).toBeUndefined();
      expect(result.current.extra).toEqual({});
    });

    it("keeps URLs clean when no default exists for the cleared key", () => {
      const { result, adapter } = renderWith("q=foo&f_team=Core", {
        arrayExtraKeys: ["team"],
      });
      act(() => result.current.clearAll());
      expect(adapter.getSearch()).toBe("atv=1");
    });

    it("setPage(1) wins over a defaults.page greater than 1", () => {
      const { result } = renderWith("", { defaults: { page: 3 } });
      expect(result.current.page).toBe(3);
      act(() => result.current.setPage(1));
      expect(result.current.page).toBe(1);
    });

    it("setLimit clamps to the range the read side accepts", () => {
      const { result } = renderWith("");
      act(() => result.current.setLimit(9999));
      expect(result.current.limit).toBe(500);
      act(() => result.current.setLimit(0));
      expect(result.current.limit).toBe(1);
    });
  });
});

describe("clearExtras", () => {
  it("clears every extra filter and resets the page, keeping search/sort", () => {
    const adapter = createMemoryAdapter(
      "q=li&sortBy=name&sortDir=desc&page=3&f_team=core&f_status=active"
    );
    const { result } = renderHook(() =>
      useTableUrlState({ urlAdapter: adapter })
    );
    act(() => result.current.clearExtras());
    expect(result.current.extra).toEqual({});
    expect(result.current.page).toBe(1);
    expect(result.current.search).toBe("li");
    expect(result.current.sortBy).toBe("name");
  });

  it("setFilterTree writes a versioned ft param; clearAll drops it", () => {
    const adapter = createMemoryAdapter("");
    const { result } = renderHook(() =>
      useTableUrlState({ urlAdapter: adapter })
    );
    act(() =>
      result.current.setFilterTree?.({
        combinator: "and",
        conditions: [{ key: "name", op: "eq", value: "Ada" }],
      })
    );
    expect(adapter.getSearch()).toContain("ft=1.");
    expect(result.current.filterTree?.conditions).toHaveLength(1);
    act(() => result.current.clearAll());
    expect(result.current.filterTree).toBeUndefined();
    expect(adapter.getSearch()).not.toContain("ft=");
  });

  it("stamps cleared markers so defaulted extras stay cleared", () => {
    const adapter = createMemoryAdapter("");
    const { result } = renderHook(() =>
      useTableUrlState({
        urlAdapter: adapter,
        defaults: { extra: { team: "core" } },
      })
    );
    expect(result.current.extra.team).toBe("core");
    act(() => result.current.clearExtras());
    // The default must NOT resurrect.
    expect(result.current.extra.team).toBeUndefined();
    expect(adapter.getSearch()).toContain("f_team=");
  });
});

describe("multi-sort chain", () => {
  it("toggleSortLevel seeds the chain from the single sort, then cycles asc → desc → removed", () => {
    const adapter = createMemoryAdapter("sortBy=name&sortDir=desc");
    const { result } = renderHook(() =>
      useTableUrlState({ urlAdapter: adapter })
    );
    act(() => result.current.toggleSortLevel("team"));
    expect(result.current.sortLevels).toEqual([
      { key: "name", dir: "desc" },
      { key: "team", dir: "asc" },
    ]);
    // Single-sort params dropped once a chain exists.
    expect(adapter.getSearch()).not.toContain("sortBy");
    act(() => result.current.toggleSortLevel("age"));
    act(() => result.current.toggleSortLevel("team"));
    expect(result.current.sortLevels).toEqual([
      { key: "name", dir: "desc" },
      { key: "team", dir: "desc" },
      { key: "age", dir: "asc" },
    ]);
    act(() => result.current.toggleSortLevel("team"));
    act(() => result.current.toggleSortLevel("team"));
    act(() => result.current.toggleSortLevel("team"));
    expect(result.current.sortLevels).toEqual([
      { key: "name", dir: "desc" },
      { key: "age", dir: "asc" },
      { key: "team", dir: "desc" },
    ]);
  });

  it("starts a one-level chain when nothing is sorted", () => {
    const adapter = createMemoryAdapter("");
    const { result } = renderHook(() =>
      useTableUrlState({ urlAdapter: adapter })
    );
    act(() => result.current.toggleSortLevel("team"));
    expect(result.current.sortLevels).toEqual([{ key: "team", dir: "asc" }]);
  });

  it("seeds from a defaulted sort, and toggling it away keeps the default cleared", () => {
    const adapter = createMemoryAdapter("");
    const { result } = renderHook(() =>
      useTableUrlState({
        urlAdapter: adapter,
        defaults: { sortBy: "name", sortDir: "desc" },
      })
    );
    act(() => result.current.toggleSortLevel("name"));
    expect(result.current.sortLevels).toEqual([]);
    expect(result.current.sortBy).toBeUndefined();
    expect(adapter.getSearch()).toContain("sortBy=");
  });

  it("a plain sort after a chain resets to one level", () => {
    const adapter = createMemoryAdapter("sortBy=name&sortDir=asc");
    const { result } = renderHook(() =>
      useTableUrlState({ urlAdapter: adapter })
    );
    act(() => result.current.toggleSortLevel("team"));
    act(() => result.current.setSort("age", "asc"));
    expect(result.current.sortLevels).toEqual([]);
    expect(result.current.sortBy).toBe("age");
  });

  it("round-trips the chain through the URL", () => {
    const adapter = createMemoryAdapter("sort=name%3Aasc,age%3Adesc");
    const { result } = renderHook(() =>
      useTableUrlState({ urlAdapter: adapter })
    );
    expect(result.current.sortLevels).toEqual([
      { key: "name", dir: "asc" },
      { key: "age", dir: "desc" },
    ]);
  });

  it("ignores malformed chain pairs from hand-edited URLs", () => {
    const adapter = createMemoryAdapter("sort=name%3Aasc,bogus,age%3Asideways");
    const { result } = renderHook(() =>
      useTableUrlState({ urlAdapter: adapter })
    );
    expect(result.current.sortLevels).toEqual([{ key: "name", dir: "asc" }]);
  });

  it("clearAll clears an active chain (rows never stay visibly sorted)", () => {
    const adapter = createMemoryAdapter("");
    const { result } = renderHook(() =>
      useTableUrlState({ urlAdapter: adapter })
    );
    act(() => result.current.toggleSortLevel("team"));
    act(() => result.current.toggleSortLevel("age"));
    expect(result.current.sortLevels).toHaveLength(2);
    act(() => result.current.clearAll());
    expect(result.current.sortLevels).toEqual([]);
    expect(adapter.getSearch()).not.toContain("sort");
  });

  it("a plain setSort resets an active chain (clicks never look dead)", () => {
    const adapter = createMemoryAdapter("sort=name%3Aasc,age%3Adesc");
    const { result } = renderHook(() =>
      useTableUrlState({ urlAdapter: adapter })
    );
    expect(result.current.sortLevels).toHaveLength(2);
    act(() => result.current.setSort("city", "asc"));
    expect(result.current.sortLevels).toEqual([]);
    expect(result.current.sortBy).toBe("city");
    expect(adapter.getSearch()).not.toContain("sort=");
  });
});

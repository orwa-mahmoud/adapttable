import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetDevWarnings } from "../utils/devWarn";
import { createMemoryAdapter } from "./historyAdapter";
import { createSavedViewsController } from "./savedViewsController";
import { forwardUrlAdapter } from "./screenHolders";
import type { UrlStateAdapter } from "./urlStateAdapter";
import { MAX_TABLE_URL_STATE_LENGTH } from "./urlStateCodec";
import { densitySlice, groupCollapseSlice } from "./viewStateSlices";
import { createTableViewStore, createUrlSliceStore } from "./viewStateStore";

const many = (name: string) =>
  Array.from({ length: 900 }, (_, index) => `${name}-${String(index)}`);
const PEOPLE = many("person");

const releases: (() => void)[] = [];

/** A table on `adapter`: its query, its folded groups and its density. */
function mount(adapter: UrlStateAdapter, urlKey?: string) {
  const query = createTableViewStore(
    { adapter, urlKey },
    { arrayExtraKeys: ["person"] }
  );
  const groups = createUrlSliceStore(
    { adapter, urlKey },
    groupCollapseSlice,
    {}
  );
  const density = createUrlSliceStore({ adapter, urlKey }, densitySlice, {});
  for (const store of [query, groups, density])
    releases.push(store.subscribe(() => undefined));
  return { query, groups, density };
}
function viewsOn(adapter: UrlStateAdapter, urlKey?: string) {
  return createSavedViewsController({
    storageKey: "views",
    storage: null,
    urlAdapter: adapter,
    urlKey,
  });
}

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  releases.splice(0).forEach((release) => release());
  resetDevWarnings();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("a saved view of a state the URL has no room for", () => {
  it("holds the filter on screen and gives it back", () => {
    const adapter = createMemoryAdapter("f_person=person-1&atv=1");
    const { query } = mount(adapter);
    const views = viewsOn(adapter);
    query.setExtra("person", PEOPLE);
    query.setSortLevels([{ key: "name", dir: "desc" }]);
    views.save("Everyone");

    query.clearExtras();
    query.setSearch("ada");
    expect(query.getSnapshot().extra).toEqual({});
    views.apply("Everyone");
    expect(query.getSnapshot()).toMatchObject({
      search: "",
      sortLevels: [{ key: "name", dir: "desc" }],
      extra: { person: PEOPLE },
    });
    // The URL has what fits of the view, and nothing of the state before it.
    const params = new URLSearchParams(adapter.getSearch());
    expect(adapter.getSearch().length).toBeLessThan(MAX_TABLE_URL_STATE_LENGTH);
    expect(params.get("sort")).toBe("name:desc");
    expect(params.has("q")).toBe(false);
    expect(params.has("f_person")).toBe(false);
  });

  it("gives back a filter and folded groups that are too long together", () => {
    const adapter = createMemoryAdapter();
    const { query, groups } = mount(adapter);
    const views = viewsOn(adapter);
    const folded = many("group");
    query.setExtra("person", PEOPLE);
    groups.set(folded);
    views.save("Both");
    query.clearExtras();
    groups.set([]);

    views.apply("Both");
    expect(query.getSnapshot().extra.person).toEqual(PEOPLE);
    expect(groups.getSnapshot()).toEqual(folded);
    // Both outlive a change of another part of the table.
    query.setSearch("ada");
    expect(query.getSnapshot().extra.person).toEqual(PEOPLE);
    expect(groups.getSnapshot()).toEqual(folded);
  });

  it("replaces such a state, also with a view the URL reads as already", () => {
    const adapter = createMemoryAdapter("f_person=person-1&atv=1");
    const { query, groups } = mount(adapter);
    const views = viewsOn(adapter);
    views.save("One");
    query.setExtra("person", PEOPLE);
    groups.set(many("group"));

    views.apply("One");
    expect(query.getSnapshot().extra.person).toEqual(["person-1"]);
    expect(groups.getSnapshot()).toEqual([]);
  });

  it("keeps two tables of one page apart", () => {
    const adapter = createMemoryAdapter();
    const left = mount(adapter, "left");
    const right = mount(adapter, "right");
    left.query.setExtra("person", PEOPLE);
    const views = viewsOn(adapter, "right");
    right.query.setSearch("ada");
    views.save("Right");
    expect(views.getSnapshot().views[0]?.search).toBe(
      "right.q=ada&right.atv=1"
    );

    right.query.setSearch("");
    views.apply("Right");
    expect(right.query.getSnapshot().search).toBe("ada");
    expect(left.query.getSnapshot().extra.person).toEqual(PEOPLE);
  });

  it("finds a table through an adapter that forwards to the page's own", () => {
    const given = createMemoryAdapter();
    const forwarding: UrlStateAdapter = { ...given };
    forwardUrlAdapter(forwarding, given);
    const { query } = mount(forwarding);
    const views = viewsOn(given);
    query.setExtra("person", PEOPLE);
    views.save("Everyone");
    query.clearExtras();
    views.apply("Everyone");
    expect(query.getSnapshot().extra.person).toEqual(PEOPLE);
  });

  it("asks nothing of a table that is gone", () => {
    const adapter = createMemoryAdapter();
    const { query } = mount(adapter);
    const views = viewsOn(adapter);
    query.setExtra("person", PEOPLE);
    releases.splice(0).forEach((release) => release());
    views.save("Nothing");
    expect(views.getSnapshot().views[0]?.search).toBe("atv=1");
  });
});

describe("a saved view and a change still waiting to be written", () => {
  it("holds the change, and one that replaces it drops it", () => {
    vi.useFakeTimers();
    const adapter = createMemoryAdapter();
    const { density } = mount(adapter);
    const views = viewsOn(adapter);
    views.save("Plain");
    density.set("compact");
    views.save("Compact");
    expect(views.getSnapshot().views[1]?.search).toContain("density=compact");

    views.apply("Plain");
    vi.runAllTimers();
    expect(density.getSnapshot()).toBe("comfortable");
    expect(adapter.getSearch()).toBe("atv=1");
  });
});

describe("a saved view that holds one sorted column as a pair", () => {
  it("opens sorted, and saves the sort as levels from then on", () => {
    const stored = new Map([
      [
        "views",
        JSON.stringify([
          { name: "Oldest", search: "q=ada&sortBy=age&sortDir=desc&atv=1" },
        ]),
      ],
    ]);
    const adapter = createMemoryAdapter();
    const { query } = mount(adapter);
    const views = createSavedViewsController({
      storageKey: "views",
      storage: {
        getItem: (key) => stored.get(key) ?? null,
        setItem: (key, value) => stored.set(key, value),
        removeItem: (key) => stored.delete(key),
      },
      urlAdapter: adapter,
    });
    releases.push(views.connect());
    views.apply("Oldest");
    expect(query.getSnapshot()).toMatchObject({
      search: "ada",
      sortLevels: [{ key: "age", dir: "desc" }],
    });

    query.toggleSortLevel("name");
    views.save("Oldest, by name");
    query.clearAll();
    views.apply("Oldest, by name");
    expect(query.getSnapshot().sortLevels).toEqual([
      { key: "age", dir: "desc" },
      { key: "name", dir: "asc" },
    ]);
    expect(adapter.getSearch()).not.toContain("sortBy");
  });
});

import { describe, expect, it, vi } from "vitest";

import type { FacetMap, SortLevel } from "../contracts/query";
import type { TableQueryParams } from "../types";
import { resetDevWarnings } from "../utils/devWarn";
import type { InfiniteQueryLike } from "./dataTier";
import { createQuerySource, type QuerySourceConfig } from "./querySource";
import { createServerSource, type ServerSourceViewState } from "./serverSource";

interface Row {
  id: string;
}

interface Page {
  rows: Row[];
  total?: number;
  facets?: FacetMap;
  next?: string | null;
}

const rowsOf = (...ids: string[]): Row[] => ids.map((id) => ({ id }));

function viewStore(overrides: Partial<ServerSourceViewState> = {}) {
  const store = {
    view: {
      page: 1,
      limit: 2,
      search: "",
      sortBy: undefined,
      sortDir: undefined,
      sortLevels: [],
      groupBy: [],
      groupAggregateOverrides: {},
      extra: {},
      filterTree: undefined,
      setPage: (page: number) => {
        store.view = { ...store.view, page };
      },
      ...overrides,
    },
    set(patch: Partial<ServerSourceViewState>) {
      store.view = { ...store.view, ...patch };
    },
  };
  return store;
}

function queryOf(
  pages: Page[] | undefined,
  overrides: Partial<InfiniteQueryLike<Page>> = {}
): InfiniteQueryLike<Page> {
  return {
    data: pages
      ? { pages, pageParams: pages.map((_, index) => index) }
      : undefined,
    isLoading: false,
    isFetching: false,
    isFetchingNextPage: false,
    hasNextPage: false,
    fetchNextPage: vi.fn(),
    refetch: vi.fn(() => Promise.resolve("refetched")),
    error: null,
    ...overrides,
  };
}

const PAGED: QuerySourceConfig<Row, TableQueryParams, Page> = {
  paginationMode: "paged",
};

describe("createQuerySource", () => {
  it("merges base params under the live view and keeps the object stable", () => {
    const source = createQuerySource<Row, TableQueryParams, Page>();
    const store = viewStore({ search: "ada", extra: { status: "open" } });
    const config: QuerySourceConfig<Row, TableQueryParams, Page> = {
      ...PAGED,
      baseParams: { page: 9, search: "stale", scope: "team" } as never,
    };
    const params = source.params(config, store.view);
    expect(params).toMatchObject({
      page: 1,
      limit: 2,
      search: "ada",
      filters: { status: "open" },
      scope: "team",
    });
    expect(source.params(config, store.view)).toBe(params);
    // An empty search is not sent at all.
    store.set({ search: "" });
    expect(source.params(config, store.view).search).toBeUndefined();
  });

  it("sends a sort chain in the shape the server source sends it", () => {
    const sortLevels: SortLevel[] = [
      { key: "team", dir: "asc" },
      { key: "age", dir: "desc" },
    ];
    const store = viewStore({ sortLevels });
    const query = createQuerySource<Row, TableQueryParams, Page>();
    const params = query.params(PAGED, store.view);
    const server = createServerSource<Row>().update(
      { rows: [], total: 0, paginationMode: "paged" },
      store.view
    );
    expect(params.sortLevels).toEqual(sortLevels);
    expect(params.sortLevels).toEqual(server.query.sortLevels);
    expect(params.sortBy).toBe(server.query.sortBy);
  });

  // The object is a query library's cache key, and an endpoint may refuse a
  // parameter it does not know.
  it("sends a single sort as sortBy and sortDir alone", () => {
    const store = viewStore({ sortBy: "team", sortDir: "desc" });
    const params = createQuerySource<Row, TableQueryParams, Page>().params(
      PAGED,
      store.view
    );
    expect(params).toMatchObject({ sortBy: "team", sortDir: "desc" });
    expect(params).not.toHaveProperty("sortLevels");
  });

  it("asks for no counts when no filter needs them", () => {
    resetDevWarnings();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const store = viewStore();
    const ask = (supports: { facets: true } | undefined) =>
      createQuerySource<Row, TableQueryParams, Page>().params(
        { ...PAGED, supports, facetKeys: [] },
        store.view
      );
    expect(ask(undefined)).not.toHaveProperty("facets");
    expect(warn).not.toHaveBeenCalled();
    expect(ask({ facets: true })).not.toHaveProperty("facets");
    warn.mockRestore();
  });

  it("gates capabilities and runs the sanitizer last", () => {
    const source = createQuerySource<Row, TableQueryParams, Page>();
    const store = viewStore({ groupBy: ["team"] });
    const bare = source.params(
      { ...PAGED, expandedIds: ["a"], facetKeys: ["team"] },
      store.view
    ) as Record<string, unknown>;
    expect(bare.groupBy).toEqual(["team"]);
    expect(bare.expandedIds).toBeUndefined();

    const declared = source.params(
      {
        ...PAGED,
        supports: { grouping: true, tree: true, facets: true },
        expandedIds: ["a"],
        facetKeys: ["team"],
        sanitizeParams: (next) => ({ ...next, limit: 99 }),
      },
      store.view
    ) as Record<string, unknown>;
    expect(declared.groupBy).toEqual(["team"]);
    expect(declared.expandedIds).toEqual(["a"]);
    expect(declared.facets).toEqual(["team"]);
    expect(declared.limit).toBe(99);
  });

  it("throws when read before params and an answer", () => {
    const source = createQuerySource<Row, TableQueryParams, Page>();
    source.commit();
    expect(() => {
      source.fetchNextPage();
    }).toThrow(/params\(\) and update\(\) first/);
  });

  it("projects the last page when paged and every page when infinite", () => {
    const pages: Page[] = [
      { rows: rowsOf("a", "b"), total: 4 },
      {
        rows: rowsOf("c", "d"),
        total: 4,
        facets: { team: [{ value: "x", label: "X", count: 1 }] },
      },
    ];
    const store = viewStore();

    const paged = createQuerySource<Row, TableQueryParams, Page>();
    paged.params(PAGED, store.view);
    const last = paged.update({ query: queryOf(pages) });
    expect(last.rows.map((row) => row.id)).toEqual(["c", "d"]);
    expect(last.total).toBe(4);

    const infinite = createQuerySource<Row, TableQueryParams, Page>();
    infinite.params({ paginationMode: "infinite" }, store.view);
    const all = infinite.update({
      query: queryOf(pages, { hasNextPage: true, isFetchingNextPage: true }),
    });
    expect(all.rows.map((row) => row.id)).toEqual(["a", "b", "c", "d"]);
    expect(all.facets).toEqual({
      team: [{ value: "x", label: "X", count: 1 }],
    });
    expect(all.hasNextPage).toBe(true);
    expect(all.isFetchingNextPage).toBe(true);
    expect(last.hasNextPage).toBe(false);
  });

  // Larger than a spread argument list can carry, in a worker thread too.
  it("holds a page of any size in both modes, pages in order", () => {
    const big: Page = {
      rows: Array.from({ length: 600_000 }, (_, index) => ({
        id: `r${index}`,
      })),
      total: 600_002,
    };
    const tail: Page = {
      rows: rowsOf("y", "z"),
      total: 600_002,
      facets: { team: [{ value: "t", label: "T", count: 2 }] },
    };
    const store = viewStore();
    for (const paginationMode of ["paged", "infinite"] as const) {
      const source = createQuerySource<Row, TableQueryParams, Page>();
      source.params({ paginationMode }, store.view);
      const frame = source.update({ query: queryOf([big]) });
      expect(frame.rows).toHaveLength(600_000);
      expect(frame.total).toBe(600_002);
    }
    const infinite = createQuerySource<Row, TableQueryParams, Page>();
    infinite.params({ paginationMode: "infinite" }, store.view);
    const frame = infinite.update({ query: queryOf([big, tail]) });
    expect(frame.rows).toHaveLength(600_002);
    expect(frame.rows[0]?.id).toBe("r0");
    expect(frame.rows[599_999]?.id).toBe("r599999");
    expect(frame.rows.slice(-2).map((row) => row.id)).toEqual(["y", "z"]);
    expect(frame.total).toBe(600_002);
    expect(frame.facets).toEqual(tail.facets);
  });

  it("falls back to the rows held when no total is reported", () => {
    const store = viewStore();
    const pages: Page[] = [{ rows: rowsOf("a") }, { rows: rowsOf("b") }];
    for (const paginationMode of ["paged", "infinite"] as const) {
      const source = createQuerySource<Row, TableQueryParams, Page>();
      source.params({ paginationMode }, store.view);
      const frame = source.update({ query: queryOf(pages) });
      expect(frame.total).toBe(frame.rows.length);
    }
    const empty = createQuerySource<Row, TableQueryParams, Page>();
    empty.params(PAGED, store.view);
    expect(empty.update({ query: queryOf([]) }).total).toBe(0);
  });

  it("re-projects on new data or a new selector key, not a new selector", () => {
    const source = createQuerySource<Row, TableQueryParams, Page>();
    source.params(PAGED, viewStore().view);
    const query = queryOf([{ rows: rowsOf("a") }]);
    const first = source.update({ query });
    const renamed = source.update({
      query,
      selectPage: (page) => ({
        rows: page.rows.map((row) => ({ id: `x${row.id}` })),
      }),
    });
    expect(renamed.rows).toBe(first.rows);
    const keyed = source.update({
      query,
      selectorKey: 1,
      selectPage: (page) => ({
        rows: page.rows.map((row) => ({ id: `x${row.id}` })),
      }),
    });
    expect(keyed.rows.map((row) => row.id)).toEqual(["xa"]);
  });

  it("appends only in infinite mode and only when nothing is on its way", async () => {
    const store = viewStore();
    const paged = createQuerySource<Row, TableQueryParams, Page>();
    paged.params(PAGED, store.view);
    const pagedQuery = queryOf([], { hasNextPage: true });
    paged.update({ query: pagedQuery });
    paged.fetchNextPage();
    expect(pagedQuery.fetchNextPage).not.toHaveBeenCalled();

    const infinite = createQuerySource<Row, TableQueryParams, Page>();
    infinite.params({ paginationMode: "infinite" }, store.view);
    const busy = queryOf([], { hasNextPage: true, isFetchingNextPage: true });
    infinite.update({ query: busy });
    infinite.fetchNextPage();
    expect(busy.fetchNextPage).not.toHaveBeenCalled();

    const ready = queryOf([], { hasNextPage: true });
    infinite.update({ query: ready });
    infinite.fetchNextPage();
    expect(ready.fetchNextPage).toHaveBeenCalledTimes(1);
    await expect(infinite.refetch()).resolves.toBe("refetched");
  });

  it("clamps a page past the end once the query settles", () => {
    const setPage = vi.fn();
    const source = createQuerySource<Row, TableQueryParams, Page>();
    const store = viewStore({ page: 9, setPage });
    source.params(PAGED, store.view);
    source.update({
      query: queryOf([{ rows: rowsOf("a"), total: 4 }], { isFetching: true }),
    });
    source.commit();
    expect(setPage).not.toHaveBeenCalled();
    source.update({ query: queryOf([{ rows: rowsOf("a"), total: 4 }]) });
    source.commit();
    expect(setPage).toHaveBeenCalledWith(2);
  });

  describe("cursor mode", () => {
    const CURSOR: QuerySourceConfig<Row, TableQueryParams, Page> = {
      paginationMode: "paged",
      supports: { cursor: true },
      nextCursor: (page) => page.next,
    };

    it("records the page's token and sends it for the next page", () => {
      const source = createQuerySource<Row, TableQueryParams, Page>();
      const store = viewStore();
      const listener = vi.fn();
      source.subscribe(listener);
      expect(
        (source.params(CURSOR, store.view) as Record<string, unknown>).cursor
      ).toBeUndefined();
      source.update({ query: queryOf([{ rows: rowsOf("a"), next: "t2" }]) });
      // The frame already counts the next page, so nothing is drawn again.
      source.commit();
      source.commit();
      store.set({ page: 2 });
      expect(
        (source.params(CURSOR, store.view) as Record<string, unknown>).cursor
      ).toBe("t2");
      source.update({ query: queryOf([{ rows: rowsOf("b"), next: null }]) });
      source.commit();
      expect(listener).not.toHaveBeenCalled();
    });

    it("counts the pages it can reach when no total is reported", () => {
      const source = createQuerySource<Row, TableQueryParams, Page>();
      const store = viewStore();
      source.params(CURSOR, store.view);
      const answer = queryOf([{ rows: rowsOf("a"), next: "t2" }]);
      expect(source.update({ query: answer })).toMatchObject({
        total: 0,
        pageCount: 2,
      });
      source.commit();

      store.set({ page: 2 });
      source.params(CURSOR, store.view);
      const last = queryOf([{ rows: rowsOf("b"), next: null }]);
      source.update({ query: last });
      source.commit();
      expect(store.view.page).toBe(2);
      expect(source.update({ query: last }).pageCount).toBe(2);
    });

    it("keeps the count a page reports", () => {
      const source = createQuerySource<Row, TableQueryParams, Page>();
      const store = viewStore();
      source.params(CURSOR, store.view);
      const frame = source.update({
        query: queryOf([{ rows: rowsOf("a"), total: 9, next: "t2" }]),
      });
      expect(frame.total).toBe(9);
      expect(frame.pageCount).toBeUndefined();
    });

    it("does not take the page before, still on screen, for the page asked for", () => {
      const source = createQuerySource<Row, TableQueryParams, Page>();
      const store = viewStore();
      const cursorAt = (page: number) => {
        store.set({ page });
        return (source.params(CURSOR, store.view) as Record<string, unknown>)
          .cursor;
      };
      source.params(CURSOR, store.view);
      const first = queryOf([{ rows: rowsOf("a"), next: "t2" }]);
      source.update({ query: first });
      source.commit();

      expect(cursorAt(2)).toBe("t2");
      // The library keeps the first page while the second loads.
      source.update({ query: first });
      source.commit();
      source.update({ query: queryOf([{ rows: rowsOf("b"), next: "t3" }]) });
      source.commit();
      expect(cursorAt(3)).toBe("t3");
    });

    it("starts over from page 1 when a link restores a page it has no token for", () => {
      const source = createQuerySource<Row, TableQueryParams, Page>();
      const store = viewStore({ page: 3 });
      source.params(CURSOR, store.view);
      source.update({ query: queryOf([{ rows: rowsOf("a"), next: "t2" }]) });
      source.commit();
      expect(store.view.page).toBe(1);
    });

    it("sends the last token a page handed over", () => {
      const source = createQuerySource<Row, TableQueryParams, Page>();
      const store = viewStore();
      source.params(CURSOR, store.view);
      source.update({ query: queryOf([{ rows: rowsOf("a"), next: "t2" }]) });
      source.commit();
      source.update({ query: queryOf([{ rows: rowsOf("a"), next: "t9" }]) });
      source.commit();
      store.set({ page: 2 });
      expect(
        (source.params(CURSOR, store.view) as Record<string, unknown>).cursor
      ).toBe("t9");
    });

    it("pages on when the reader returns to a query before the other answers", () => {
      const source = createQuerySource<Row, TableQueryParams, Page>();
      const store = viewStore();
      const first = queryOf([{ rows: rowsOf("a"), next: "t2" }]);
      const draw = (query: InfiniteQueryLike<Page>) => {
        source.params(CURSOR, store.view);
        const frame = source.update({ query });
        source.commit();
        return frame;
      };
      draw(first);
      // Another search is asked for and dropped; the first answer stays.
      store.set({ search: "ada" });
      draw(first);
      expect(draw(first).pageCount).toBe(1);
      store.set({ search: "" });
      draw(first);
      expect(draw(first).pageCount).toBe(2);
      store.set({ page: 2 });
      expect(
        (source.params(CURSOR, store.view) as Record<string, unknown>).cursor
      ).toBe("t2");
    });

    it("restarts the trail from page 1 when the query means something else", () => {
      const source = createQuerySource<Row, TableQueryParams, Page>();
      const store = viewStore();
      const listener = vi.fn();
      const unsubscribe = source.subscribe(listener);
      source.params(CURSOR, store.view);
      source.update({ query: queryOf([{ rows: rowsOf("a"), next: "t2" }]) });
      source.commit();
      store.set({ page: 2 });

      store.set({
        filterTree: {
          combinator: "and",
          conditions: [{ key: "id", op: "eq", value: "a" }],
        },
      });
      source.params(CURSOR, store.view);
      source.update({ query: queryOf(undefined) });
      source.commit();
      expect(store.view.page).toBe(1);
      expect(listener).toHaveBeenCalledTimes(1);
      store.set({ page: 2 });
      expect(
        (source.params(CURSOR, store.view) as Record<string, unknown>).cursor
      ).toBeUndefined();
      unsubscribe();
    });
  });

  it("describes the rows on screen by the answer's own marker", () => {
    const source = createQuerySource<Row, TableQueryParams, Page>();
    const store = viewStore({ groupBy: ["team"] });
    const config = (
      fn: string
    ): QuerySourceConfig<Row, TableQueryParams, Page> => ({
      ...PAGED,
      supports: { grouping: true, aggregates: true },
      aggregates: [{ key: "amount", fn }],
    });
    source.params(config("sum"), store.view);
    const first = source.update({
      query: queryOf([{ rows: rowsOf("a") }], { dataUpdatedAt: 1 }),
    });
    expect(first.groupAggregations).toEqual({ amount: "sum" });
    source.commit();

    source.params(config("avg"), store.view);
    source.update({
      query: queryOf([{ rows: rowsOf("a") }], {
        dataUpdatedAt: 0,
        isFetching: true,
      }),
    });
    source.commit();
    expect(
      source.update({
        query: queryOf([{ rows: rowsOf("a") }], { dataUpdatedAt: 0 }),
      }).groupAggregations
    ).toEqual({ amount: "sum" });

    source.update({
      query: queryOf([{ rows: rowsOf("a") }], { dataUpdatedAt: 2 }),
    });
    source.commit();
    expect(
      source.update({
        query: queryOf([{ rows: rowsOf("a") }], { dataUpdatedAt: 2 }),
      }).groupAggregations
    ).toEqual({ amount: "avg" });
  });
});

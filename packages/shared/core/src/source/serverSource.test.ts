import { afterEach, describe, expect, it, vi } from "vitest";

import type { ColumnMetadata } from "../contracts/columns";
import { resetDevWarnings } from "../utils/devWarn";
import type { TableQueryListener } from "./dataTier";
import {
  createServerSource,
  type ServerSource,
  type ServerSourceConfig,
  type ServerSourceViewState,
} from "./serverSource";

interface Row {
  id: string;
  amount: number;
}

const rowsOf = (...ids: string[]): Row[] =>
  ids.map((id) => ({ id, amount: 1 }));

/** A view-state store in miniature: `setPage` moves `page`. */
function viewStore(overrides: Partial<ServerSourceViewState> = {}) {
  const store = {
    view: {
      page: 1,
      limit: 2,
      search: "",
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

function config(
  overrides: Partial<ServerSourceConfig<Row>> = {}
): ServerSourceConfig<Row> {
  return {
    rows: rowsOf("a", "b"),
    total: 10,
    paginationMode: "paged",
    ...overrides,
  };
}

/** Render and commit, the way a binding does once a frame is on screen. */
function render(
  source: ServerSource<Row>,
  cfg: ServerSourceConfig<Row>,
  store: ReturnType<typeof viewStore>
) {
  const frame = source.update(cfg, store.view);
  source.commit();
  return frame;
}

afterEach(() => {
  vi.restoreAllMocks();
  resetDevWarnings();
});

describe("createServerSource", () => {
  it("builds the query from the view and sends it once per change", () => {
    const listener = vi.fn<TableQueryListener>();
    const source = createServerSource<Row>();
    const store = viewStore({
      search: "ada",
      sortLevels: [{ key: "amount", dir: "asc" }],
    });

    const frame = render(source, config({ onQueryChange: listener }), store);
    expect(frame.query).toMatchObject({
      page: 1,
      limit: 2,
      search: "ada",
      sortLevels: [{ key: "amount", dir: "asc" }],
      filters: {},
    });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0]?.[1].key).toBe(frame.queryKey);

    // A re-render with the same values sends nothing.
    render(source, config({ onQueryChange: listener }), store);
    expect(listener).toHaveBeenCalledTimes(1);

    store.set({ page: 2 });
    render(source, config({ onQueryChange: listener }), store);
    expect(listener).toHaveBeenCalledTimes(2);
    // The superseded request is aborted.
    expect(listener.mock.calls[0]?.[1].signal.aborted).toBe(true);
    expect(listener.mock.calls[1]?.[1].signal.aborted).toBe(false);
  });

  it("sends only the tree conditions that filter, so an empty one costs no request", () => {
    const listener = vi.fn<TableQueryListener>();
    const source = createServerSource<Row>();
    const done = { key: "amount", op: "gte", value: 1 };
    const cfg = config({
      onQueryChange: listener,
      supports: { filterTree: true },
    });
    const store = viewStore({
      filterTree: { combinator: "and", conditions: [done] },
    });
    const frame = render(source, cfg, store);
    expect(frame.query.filterTree).toEqual({
      combinator: "and",
      conditions: [done],
    });

    // A condition the reader has just added, with no value yet, filters
    // nothing: the server is asked the same question, so not asked again.
    store.set({
      filterTree: {
        combinator: "and",
        conditions: [done, { key: "id", op: "eq" }],
      },
    });
    const next = render(source, cfg, store);
    expect(next.query.filterTree).toEqual({
      combinator: "and",
      conditions: [done],
    });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("does nothing before the first update", () => {
    const source = createServerSource<Row>();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    source.commit();
    source.setPage(2);
    source.fetchNextPage();
    source.refetch();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("gates capabilities on what the source declares", () => {
    const source = createServerSource<Row>();
    const store = viewStore({ groupBy: ["amount"] });
    const bare = render(
      source,
      config({ expandedIds: ["a"], facetKeys: ["amount"] }),
      store
    );
    expect(bare.query.groupBy).toBeUndefined();
    expect(bare.query.expandedIds).toBeUndefined();
    expect(bare.query.facets).toBeUndefined();

    const declared = render(
      createServerSource<Row>(),
      config({
        supports: { grouping: true, tree: true, facets: true },
        expandedIds: ["a"],
        facetKeys: ["amount"],
      }),
      store
    );
    expect(declared.query.groupBy).toEqual(["amount"]);
    expect(declared.query.expandedIds).toEqual(["a"]);
    expect(declared.query.facets).toEqual(["amount"]);
  });

  it("keys identical updates the same", () => {
    const source = createServerSource<Row>();
    const store = viewStore();
    const aggregates = [{ key: "amount", fn: "sum" }];
    const columns: ColumnMetadata<Row>[] = [
      { key: "amount", aggregatable: true },
    ];
    const cfg = config({
      supports: { grouping: true, aggregates: true },
      aggregates,
      columns,
    });
    const first = source.update(cfg, store.view);
    const second = source.update(cfg, store.view);
    expect(second.query.aggregates).toEqual(first.query.aggregates);
    expect(second.queryKey).toBe(first.queryKey);
  });

  it("aborts the previous request even when the handler goes away", () => {
    const listener = vi.fn<TableQueryListener>();
    const source = createServerSource<Row>();
    const store = viewStore();
    render(source, config({ onQueryChange: listener }), store);
    store.set({ page: 2 });
    render(source, config(), store);
    expect(listener.mock.calls[0]?.[1].signal.aborted).toBe(true);
    // Page 2 was never asked for, so coming back asks for it, once.
    render(source, config({ onQueryChange: listener }), store);
    render(source, config({ onQueryChange: listener }), store);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener.mock.calls[1]?.[0]).toMatchObject({ page: 2 });
  });

  it("refetches by sending the same query again", () => {
    const listener = vi.fn<TableQueryListener>();
    const source = createServerSource<Row>();
    const store = viewStore();
    const onChange = vi.fn();
    source.subscribe(onChange);
    render(source, config({ onQueryChange: listener }), store);
    const before = source.revision();

    source.refetch();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(source.revision()).toBe(before + 1);
    render(source, config({ onQueryChange: listener }), store);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener.mock.calls[1]?.[1].key).toBe(
      listener.mock.calls[0]?.[1].key
    );
  });

  it("warns and does nothing on refetch without a handler", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const source = createServerSource<Row>();
    const onChange = vi.fn();
    const unsubscribe = source.subscribe(onChange);
    render(source, config(), viewStore());
    source.refetch();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("refetch() has nothing to re-run")
    );
    expect(onChange).not.toHaveBeenCalled();
    unsubscribe();
  });

  it("aborts on dispose and sends again on the next commit", () => {
    const listener = vi.fn<TableQueryListener>();
    const source = createServerSource<Row>();
    const store = viewStore();
    render(source, config({ onQueryChange: listener }), store);
    source.dispose();
    expect(listener.mock.calls[0]?.[1].signal.aborted).toBe(true);
    source.commit();
    expect(listener).toHaveBeenCalledTimes(2);
    // Disposing with nothing in flight is harmless.
    const idle = createServerSource<Row>();
    idle.dispose();
  });

  describe("first load", () => {
    it("covers the first load only", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      expect(
        render(source, config({ rows: [], loading: true }), store).isLoading
      ).toBe(true);
      expect(render(source, config({ rows: [] }), store).isLoading).toBe(false);
      // A later refresh that empties the rows never raises it again.
      expect(
        render(source, config({ rows: [], loading: true }), store).isLoading
      ).toBe(false);
    });
  });

  describe("clamping", () => {
    it("moves a page past the end to the last page once loaded", () => {
      const source = createServerSource<Row>();
      const store = viewStore({ page: 99 });
      render(source, config({ loading: true }), store);
      expect(store.view.page).toBe(99);
      render(source, config(), store);
      expect(store.view.page).toBe(5);
    });

    it("goes back to a page of the longer list before its answer is in", () => {
      const source = createServerSource<Row>();
      const store = viewStore({ page: 3, search: "" });
      const few = rowsOf("x");
      render(
        source,
        config({ rows: few, total: 1 }),
        viewStore({ search: "x" })
      );
      // Back: the search is gone and page 3 is asked for, while the host still
      // shows the one row of the search and reports no loading.
      render(source, config({ rows: few, total: 1 }), store);
      render(source, config({ rows: few, total: 1 }), store);
      expect(store.view.page).toBe(3);
      // The answer counts the query asked, so it limits the page again.
      render(source, config({ rows: rowsOf("a", "b"), total: 4 }), store);
      expect(store.view.page).toBe(2);
    });

    it("leaves a page in range alone", () => {
      const setPage = vi.fn();
      const source = createServerSource<Row>();
      render(source, config(), viewStore({ page: 5, setPage }));
      expect(setPage).not.toHaveBeenCalled();
    });

    it("goes by the tokens in cursor mode, whatever the total", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      const answer = (total: number, nextCursor: string | null, id: string) =>
        config({
          rows: rowsOf(id),
          total,
          nextCursor,
          supports: { cursor: true },
        });
      // Ten rows fill five pages; one of them and the next have a token.
      expect(render(source, answer(10, "t2", "a"), store).pageCount).toBe(2);
      source.setPage(5);
      expect(store.view.page).toBe(1);
      source.setPage(2);
      render(source, answer(10, "t2", "a"), store);
      expect(render(source, answer(10, "t3", "b"), store).pageCount).toBe(3);
      // A total that shrank does not take the reader off a page they hold.
      render(source, answer(1, null, "c"), store);
      expect(store.view.page).toBe(2);
    });

    it("leaves a cursor's page once its rows are gone", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      const answer = (
        total: number,
        nextCursor: string | null,
        ...ids: string[]
      ) =>
        config({
          rows: rowsOf(...ids),
          total,
          nextCursor,
          supports: { cursor: true },
        });
      render(source, answer(3, "t2", "a", "b"), store);
      source.setPage(2);
      const third = answer(3, null, "c");
      render(source, third, store);
      // The request that finds the page empty is on its way, then answered.
      render(source, { ...third, loading: true }, store);
      expect(store.view.page).toBe(2);
      render(source, answer(2, null), store);
      expect(store.view.page).toBe(1);
    });

    it("starts from page 1 on a page with no token, whatever the total", () => {
      const source = createServerSource<Row>();
      const store = viewStore({ page: 99 });
      render(source, config({ supports: { cursor: true } }), store);
      expect(store.view.page).toBe(1);
    });
  });

  describe("cursor mode", () => {
    const cursor = { cursor: true } as const;

    it("records each token and sends it for the page it opens", () => {
      const source = createServerSource<Row>();
      const store = viewStore({ page: 1 });
      const onChange = vi.fn();
      source.subscribe(onChange);

      const first = render(
        source,
        config({
          supports: cursor,
          nextCursor: "t2",
          paginationMode: "infinite",
        }),
        store
      );
      expect(first.query.cursor).toBeUndefined();
      expect(first.hasNextPage).toBe(true);
      // The frame already knows of the next page, so nothing is drawn again.
      expect(onChange).not.toHaveBeenCalled();

      source.setPage(2);
      expect(store.view.page).toBe(2);
      const second = render(
        source,
        config({ supports: cursor, nextCursor: null }),
        store
      );
      expect(second.query.cursor).toBe("t2");
    });

    it("adds no page after the last one when the host reports no loading", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      const first = config({
        rows: rowsOf("a", "b"),
        total: 0,
        supports: cursor,
        nextCursor: "t2",
      });
      render(source, first, store);
      source.setPage(2);
      // The page has moved; the answer has not arrived.
      render(source, first, store);
      render(
        source,
        config({
          rows: rowsOf("c"),
          total: 0,
          supports: cursor,
          nextCursor: null,
        }),
        store
      );
      source.setPage(3);
      expect(store.view.page).toBe(2);
    });

    // A server may hand out one scroll id for every page.
    it("keeps paging when every answer carries the same token", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      const answer = (...ids: string[]) =>
        config({
          rows: rowsOf(...ids),
          total: 0,
          supports: cursor,
          nextCursor: "scroll",
        });
      render(source, answer("a", "b"), store);
      source.setPage(2);
      render(source, answer("c", "d"), store);
      source.setPage(3);
      expect(store.view.page).toBe(3);
    });

    it("starts over from page 1 when a link restores a page it has no token for", () => {
      const source = createServerSource<Row>();
      const store = viewStore({ page: 3 });
      render(
        source,
        config({
          rows: rowsOf("a"),
          total: 0,
          supports: cursor,
          nextCursor: "t2",
        }),
        store
      );
      expect(store.view.page).toBe(1);
    });

    it("keeps a refetched page's token for the page it opens", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      const answer = (rows: readonly Row[], nextCursor: string) =>
        config({ rows, total: 0, supports: cursor, nextCursor });
      render(source, answer(rowsOf("a"), "t2"), store);
      const again = answer(rowsOf("a"), "t2");
      render(source, again, store);
      // Page 2 is asked for; the refetched first page is still on screen.
      source.setPage(2);
      expect(render(source, again, store).pageCount).toBe(2);
      render(source, answer(rowsOf("b"), "t3"), store);
      source.setPage(3);
      expect(
        source.update(answer(rowsOf("b"), "t3"), store.view).query.cursor
      ).toBe("t3");
    });

    it("counts from the first page after a link to a page it has no token for", () => {
      const source = createServerSource<Row>();
      const store = viewStore({ page: 3 });
      const answer = config({
        rows: rowsOf("a"),
        total: 0,
        supports: cursor,
        nextCursor: "t2",
      });
      render(source, answer, store);
      expect(render(source, answer, store).pageCount).toBe(2);
    });

    it("counts the pages it can reach, and none before there are rows", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      const answer = (rows: readonly Row[], nextCursor: string | null) =>
        config({ rows, total: 0, supports: cursor, nextCursor });
      expect(render(source, answer([], null), store).pageCount).toBeUndefined();
      // The frame that shows the first page already knows of the second.
      const listener = vi.fn();
      source.subscribe(listener);
      expect(render(source, answer(rowsOf("a"), "t2"), store).pageCount).toBe(
        2
      );
      expect(listener).not.toHaveBeenCalled();
      source.setPage(2);
      expect(render(source, answer(rowsOf("b"), null), store).pageCount).toBe(
        2
      );
    });

    it("waits for the response before recording its token", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      render(
        source,
        config({ supports: cursor, nextCursor: "t2", loading: true }),
        store
      );
      source.setPage(3);
      expect(store.view.page).toBe(1);
    });

    it("ignores a page no token reaches", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      render(source, config({ supports: cursor }), store);
      source.setPage(3);
      expect(store.view.page).toBe(1);
      source.setPage(1);
      expect(store.view.page).toBe(1);
    });

    it("drops the trail and returns to page 1 when the base query moves", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      render(source, config({ supports: cursor, nextCursor: "t2" }), store);
      source.setPage(2);
      render(source, config({ supports: cursor, nextCursor: "t3" }), store);

      store.set({ search: "new" });
      const onChange = vi.fn();
      source.subscribe(onChange);
      render(source, config({ supports: cursor, nextCursor: null }), store);
      expect(store.view.page).toBe(1);
      expect(onChange).toHaveBeenCalled();
      const next = source.update(config({ supports: cursor }), store.view);
      expect(next.query.cursor).toBeUndefined();
    });

    it("pages on when the reader returns to a query before the other answers", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      const first = config({ total: 0, supports: cursor, nextCursor: "t2" });
      render(source, first, store);
      // Another search is asked for and dropped; the first answer stays.
      store.set({ search: "ada" });
      render(source, first, store);
      expect(render(source, first, store).pageCount).toBe(1);
      store.set({ search: "" });
      render(source, first, store);
      expect(render(source, first, store).pageCount).toBe(2);
      source.setPage(2);
      expect(store.view.page).toBe(2);
      expect(source.update(first, store.view).query.cursor).toBe("t2");
    });

    it("keeps a later page's token out of the first page it returns to", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      const answer = (rows: readonly Row[], nextCursor: string) =>
        config({ rows, total: 0, supports: cursor, nextCursor });
      render(source, answer(rowsOf("a"), "t2"), store);
      source.setPage(2);
      const second = answer(rowsOf("b"), "t3");
      render(source, second, store);
      store.set({ search: "ada" });
      render(source, second, store);
      store.set({ search: "" });
      render(source, second, store);
      expect(store.view.page).toBe(1);
      expect(render(source, second, store).pageCount).toBe(1);
      source.setPage(2);
      expect(store.view.page).toBe(1);
    });

    it("draws nothing again for a token it already has", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      const onChange = vi.fn();
      source.subscribe(onChange);
      render(source, config({ supports: cursor, nextCursor: "t2" }), store);
      render(
        source,
        config({ supports: cursor, nextCursor: "t2", loading: true }),
        store
      );
      render(source, config({ supports: cursor, nextCursor: "t2" }), store);
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe("infinite appends", () => {
    const infinite = { paginationMode: "infinite" } as const;

    it("appends the next page to the rows on screen", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      const pageOne = rowsOf("a", "b");
      const frame = render(
        source,
        config({ ...infinite, rows: pageOne }),
        store
      );
      expect(frame.hasNextPage).toBe(true);

      source.fetchNextPage();
      expect(store.view.page).toBe(2);
      const pending = render(
        source,
        config({ ...infinite, rows: pageOne, loading: true }),
        store
      );
      expect(pending.isFetchingNextPage).toBe(true);
      expect(pending.rows.map((row) => row.id)).toEqual(["a", "b"]);
      // Pending, so a second call is ignored.
      source.fetchNextPage();
      expect(store.view.page).toBe(2);

      const landed = render(
        source,
        config({ ...infinite, rows: rowsOf("c", "d") }),
        store
      );
      expect(landed.isFetchingNextPage).toBe(false);
      expect(landed.rows.map((row) => row.id)).toEqual(["a", "b", "c", "d"]);
    });

    it("does not append when paged, loading, or at the end", () => {
      const store = viewStore();
      const paged = createServerSource<Row>();
      render(paged, config(), store);
      paged.fetchNextPage();

      const loading = createServerSource<Row>();
      render(loading, config({ ...infinite, loading: true }), store);
      loading.fetchNextPage();

      const ended = createServerSource<Row>();
      render(ended, config({ ...infinite, total: 2 }), store);
      ended.fetchNextPage();

      expect(store.view.page).toBe(1);
    });

    it("drops the loaded pages when the query moves", () => {
      const source = createServerSource<Row>();
      const store = viewStore();
      const pageOne = rowsOf("a", "b");
      render(source, config({ ...infinite, rows: pageOne }), store);
      source.fetchNextPage();
      store.set({ search: "ada", page: 1 });
      render(source, config({ ...infinite, rows: pageOne }), store);
      const after = render(
        source,
        config({ ...infinite, rows: rowsOf("c", "d") }),
        store
      );
      expect(after.rows.map((row) => row.id)).toEqual(["c", "d"]);
    });

    /** Pages 1 and 2 on screen, page 3 of 3 asked for. */
    function askedForPageThree(overrides: Partial<ServerSourceConfig<Row>>) {
      const listener = vi.fn<TableQueryListener>();
      const source = createServerSource<Row>();
      const store = viewStore();
      const host = (patch: Partial<ServerSourceConfig<Row>>) =>
        render(
          source,
          config({
            ...infinite,
            total: 6,
            onQueryChange: listener,
            ...overrides,
            ...patch,
          }),
          store
        );
      host({ rows: rowsOf("a", "b"), nextCursor: "t2" });
      source.fetchNextPage();
      const pageTwo = rowsOf("c", "d");
      host({ rows: pageTwo, nextCursor: "t3" });
      source.fetchNextPage();
      host({ rows: pageTwo, nextCursor: "t3", loading: true });
      return { source, store, host, listener, pageTwo };
    }
    const ids = (frame: { readonly rows: readonly Row[] }) =>
      frame.rows.map((row) => row.id);
    const error = new Error("offline");

    it.each([
      ["keeps the last page's rows", {}, false],
      ["clears its rows", {}, true],
      ["pages by cursor", { supports: { cursor: true }, total: 0 }, false],
    ] as const)(
      "keeps the loaded pages when the next one fails and the host %s",
      (_name, overrides, clears) => {
        const { source, store, host, listener, pageTwo } =
          askedForPageThree(overrides);
        const kept = { rows: clears ? [] : pageTwo, nextCursor: "t3" };
        const failed = host({ ...kept, error });
        expect(ids(failed)).toEqual(["a", "b", "c", "d"]);
        expect(failed.isFetchingNextPage).toBe(false);
        expect(failed.hasNextPage).toBe(true);

        // The app clears the error and the reader scrolls on: the page that
        // failed is asked for again, not the one after it.
        const cleared = host(kept);
        expect(cleared.isFetchingNextPage).toBe(false);
        expect(cleared.hasNextPage).toBe(true);
        const sent = listener.mock.calls.length;
        source.fetchNextPage();
        expect(store.view.page).toBe(3);
        const again = host({ ...kept, loading: true });
        expect(again.isFetchingNextPage).toBe(true);
        expect(listener).toHaveBeenCalledTimes(sent + 1);
        expect(listener.mock.calls[sent]?.[0]).toMatchObject({ page: 3 });

        const landed = host({ rows: rowsOf("e", "f"), nextCursor: null });
        expect(ids(landed)).toEqual(["a", "b", "c", "d", "e", "f"]);
        expect(landed.hasNextPage).toBe(false);
      }
    );

    it("puts a live change of the last page in its place while the next loads", () => {
      const { host, pageTwo } = askedForPageThree({});
      const patched = [pageTwo[0]!, { id: "d", amount: 9 }];
      const during = host({ rows: patched, loading: true });
      expect(ids(during)).toEqual(["a", "b", "c", "d"]);
      expect(during.rows[3]?.amount).toBe(9);
      expect(during.isFetchingNextPage).toBe(true);
      // A second change, and one that adds a row.
      const again = host({
        rows: [...rowsOf("n"), ...patched],
        loading: true,
      });
      expect(ids(again)).toEqual(["a", "b", "n", "c", "d"]);
      const landed = host({ rows: rowsOf("e", "f") });
      expect(ids(landed)).toEqual(["a", "b", "n", "c", "d", "e", "f"]);
      expect(landed.rows[4]?.amount).toBe(9);
    });

    it("puts a live change in place while the next page has failed", () => {
      const { host, pageTwo } = askedForPageThree({
        supports: { cursor: true },
        total: 0,
      });
      host({ rows: pageTwo, nextCursor: "t3", error });
      const patched = [{ id: "c", amount: 9 }, pageTwo[1]!];
      const frame = host({ rows: patched, nextCursor: "t3", error });
      expect(ids(frame)).toEqual(["a", "b", "c", "d"]);
      expect(frame.rows[2]?.amount).toBe(9);
      expect(frame.hasNextPage).toBe(true);
    });

    it("shows a next page already in a cache while it refreshes", () => {
      const { host } = askedForPageThree({});
      const cached = rowsOf("e", "f");
      const early = host({ rows: cached, loading: true });
      expect(ids(early)).toEqual(["a", "b", "c", "d", "e", "f"]);
      expect(early.isFetchingNextPage).toBe(false);
      const patched = [cached[0]!, { id: "f", amount: 9 }];
      const during = host({ rows: patched, loading: true });
      expect(ids(during)).toEqual(["a", "b", "c", "d", "e", "f"]);
      expect(ids(host({ rows: patched }))).toEqual([
        "a",
        "b",
        "c",
        "d",
        "e",
        "f",
      ]);
    });

    it("appends the failed page when a retry brings it", () => {
      const { source, host, pageTwo } = askedForPageThree({});
      host({ rows: pageTwo, error });
      source.refetch();
      // This host keeps its error until the answer is in.
      expect(ids(host({ rows: pageTwo, error, loading: true }))).toEqual([
        "a",
        "b",
        "c",
        "d",
      ]);
      expect(ids(host({ rows: rowsOf("e", "f") }))).toEqual([
        "a",
        "b",
        "c",
        "d",
        "e",
        "f",
      ]);
    });

    it("asks for nothing when the failed page has no handler to send it", () => {
      const warn = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      const { source, store, host, pageTwo } = askedForPageThree({
        onQueryChange: undefined,
      });
      host({ rows: pageTwo, error });
      const after = host({ rows: pageTwo });
      source.fetchNextPage();
      expect(store.view.page).toBe(3);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(ids(after)).toEqual(["a", "b", "c", "d"]);
    });

    it("keeps every page when a refresh of the last one fails", () => {
      const { source, store, host } = askedForPageThree({ total: 10 });
      const pageThree = rowsOf("e", "f");
      host({ rows: pageThree });
      host({ rows: pageThree, loading: true });
      const failed = host({ rows: pageThree, error });
      expect(ids(failed)).toEqual(["a", "b", "c", "d", "e", "f"]);
      const after = host({ rows: pageThree });
      expect(ids(after)).toEqual(["a", "b", "c", "d", "e", "f"]);
      source.fetchNextPage();
      expect(store.view.page).toBe(4);
    });
  });

  describe("aggregate operations", () => {
    const supports = { grouping: true, aggregates: true } as const;
    const columns: ColumnMetadata<Row>[] = [
      { key: "amount", aggregatable: true },
    ];

    it("describes the rows on screen by the response they answer", () => {
      const source = createServerSource<Row>();
      const store = viewStore({ groupBy: ["amount"] });
      const onChange = vi.fn();
      source.subscribe(onChange);
      const sum = config({
        supports,
        columns,
        aggregates: [{ key: "amount", fn: "sum" }],
      });
      const first = render(source, sum, store);
      expect(first.groupAggregations).toEqual({ amount: "sum" });

      const avg = config({
        supports,
        columns,
        aggregates: [{ key: "amount", fn: "avg" }],
      });
      const asked = render(source, { ...avg, loading: true }, store);
      // The old numbers are still up while the request travels.
      expect(asked.groupAggregations).toEqual({ amount: "sum" });

      render(source, { ...avg, responseKey: asked.queryKey }, store);
      expect(onChange).toHaveBeenCalled();
      const answered = source.update(
        { ...avg, responseKey: asked.queryKey },
        store.view
      );
      expect(answered.groupAggregations).toEqual({ amount: "avg" });
    });
  });

  it("stops telling a listener once it unsubscribes", () => {
    const source = createServerSource<Row>();
    const listener = vi.fn();
    const unsubscribe = source.subscribe(listener);
    unsubscribe();
    render(source, config({ onQueryChange: vi.fn() }), viewStore());
    source.refetch();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("a tier that becomes the server tier", () => {
  it("sends the query once a handler arrives, though the view did not move", () => {
    const source = createServerSource<Row>();
    const store = viewStore();
    render(source, config(), store);
    const listener = vi.fn<TableQueryListener>();
    render(source, config({ onQueryChange: listener }), store);
    expect(listener).toHaveBeenCalledTimes(1);
    render(source, config({ onQueryChange: listener }), store);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

/**
 * The router adapter.
 *
 * Small enough that the tests are mostly about the two things a hand-copied
 * recipe got wrong: whether the search string carries its "?", and whether a
 * change is a push or a replace.
 */
import { describe, expect, it, vi } from "vitest";

import { routerUrlAdapter } from "./routerAdapter";
import { groupCollapseSlice } from "./viewStateSlices";
import { createTableViewStore, createUrlSliceStore } from "./viewStateStore";

describe("routerUrlAdapter", () => {
  it("reports the router's current search", () => {
    const adapter = routerUrlAdapter({
      search: "page=2&q=ali",
      navigate: () => undefined,
    });

    expect(adapter.getSearch()).toBe("page=2&q=ali");
  });

  it("tolerates a search that still carries its question mark", () => {
    // Every router spells this differently and none of them are wrong.
    const adapter = routerUrlAdapter({
      search: "?page=2",
      navigate: () => undefined,
    });

    expect(adapter.getSearch()).toBe("page=2");
  });

  it("replaces by default, because a keystroke is not a page", () => {
    const navigate = vi.fn();
    routerUrlAdapter({ search: "", navigate }).setSearch("q=a");

    expect(navigate).toHaveBeenCalledWith("q=a", { push: false });
  });

  it("pushes when the caller asks", () => {
    const navigate = vi.fn();
    routerUrlAdapter({ search: "", navigate }).setSearch("q=a", { push: true });

    expect(navigate).toHaveBeenCalledWith("q=a", { push: true });
  });

  it("goes nowhere for a change that leaves the URL as it is", () => {
    const navigate = vi.fn();
    const store = createTableViewStore(
      { adapter: routerUrlAdapter({ search: "?q=ali&atv=1", navigate }) },
      { paginationMode: "infinite" }
    );
    store.setPage(2);
    store.setPage(3);
    expect(store.getSnapshot().page).toBe(3);
    expect(navigate).not.toHaveBeenCalled();
    store.setSearch("ada");
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it("adds a history entry the caller asks for, whatever the search", () => {
    const navigate = vi.fn();
    routerUrlAdapter({ search: "q=a", navigate }).setSearch("q=a", {
      push: true,
    });
    expect(navigate).toHaveBeenCalledWith("q=a", { push: true });
  });

  it("reports no external changes, and unsubscribes cleanly", () => {
    // The router's own re-render IS the notification; subscribing would
    // deliver it twice and re-render for free.
    const onChange = vi.fn();
    const unsubscribe = routerUrlAdapter({
      search: "",
      navigate: () => undefined,
    }).subscribe(onChange);

    expect(onChange).not.toHaveBeenCalled();
    expect(() => {
      unsubscribe();
    }).not.toThrow();
  });

  it("reads the search it was built with, not one captured earlier", () => {
    // The caller rebuilds on navigation; this is what makes that work.
    const first = routerUrlAdapter({
      search: "page=1",
      navigate: () => undefined,
    });
    const second = routerUrlAdapter({
      search: "page=2",
      navigate: () => undefined,
    });

    expect(first.getSearch()).toBe("page=1");
    expect(second.getSearch()).toBe("page=2");
  });
});

// React Router and the Next.js App Router give their new search only with the
// render that follows a navigation, so the adapter outlives several writes.
describe("a second change before the route has landed", () => {
  function route(search = "") {
    const navigate = vi.fn<(next: string) => void>();
    const adapter = routerUrlAdapter({ search, navigate });
    const landed = () =>
      Object.fromEntries(new URLSearchParams(navigate.mock.lastCall?.[0]));
    return { adapter, navigate, landed };
  }

  it("keeps the sort when the page is turned next", () => {
    const { adapter, landed } = route();
    const store = createTableViewStore({ adapter });
    store.setSortLevels([{ key: "name", dir: "desc" }]);
    store.setPage(2);
    expect(landed()).toMatchObject({
      sort: "name:desc",
      page: "2",
    });
  });

  it("keeps the sort when a cursor source goes back to its first page", () => {
    const { adapter, landed } = route();
    const store = createTableViewStore({ adapter });
    store.setSortLevels([{ key: "name", dir: "desc" }]);
    store.setPage(1);
    expect(landed()).toMatchObject({
      sort: "name:desc",
    });
  });

  it("keeps one part of the table's state when another is written", () => {
    const { adapter, landed } = route("tab=open");
    const store = createTableViewStore({ adapter });
    const groups = createUrlSliceStore({ adapter }, groupCollapseSlice, {});
    store.setSearch("ada");
    groups.set(["a"]);
    expect(landed()).toMatchObject({ tab: "open", q: "ada", groupClosed: "a" });
  });
});

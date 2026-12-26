/**
 * A router hands the table a new adapter for each address. The table keeps
 * what it holds beside the address, and still hears the address change.
 */
import { routerUrlAdapter } from "@adapttable/core";
import { resetDevWarnings } from "@adapttable/core/binding";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { memo, useMemo, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useFrontendData } from "../source/useFrontendData";
import { type UrlStateAdapter, useResolvedAdapter } from "./adapter";
import { useColumnLayoutUrlState } from "./useColumnLayoutUrlState";
import { useTableUrlState } from "./useTableUrlState";

const DATA = Array.from({ length: 80 }, (_, i) => ({ id: String(i) }));

/** The documented recipe, over a router reduced to its search string. */
function useRouter(initial = "") {
  const [search, setSearch] = useState(initial);
  const urlAdapter = useMemo(
    () =>
      routerUrlAdapter({
        search,
        navigate: (next) => {
          setSearch(next);
        },
      }),
    [search]
  );
  return { search, go: setSearch, urlAdapter };
}

describe("a router's adapter, rebuilt for each address", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    resetDevWarnings();
  });

  it("keeps the pages an infinite list has loaded", () => {
    const { result } = renderHook(() => {
      const router = useRouter();
      const source = useFrontendData({
        data: DATA,
        urlAdapter: router.urlAdapter,
        paginationMode: "infinite",
        defaults: { limit: 20 },
      });
      return { router, source };
    });
    act(() => {
      result.current.source.fetchNextPage();
    });
    act(() => {
      result.current.source.fetchNextPage();
    });
    expect(result.current.source.rows).toHaveLength(60);

    // Another table, or the app, writes the address.
    act(() => {
      result.current.router.go(`${result.current.router.search}&tab=two`);
    });
    expect(result.current.source.rows).toHaveLength(60);
  });

  it("follows the address it is given", () => {
    const { result } = renderHook(() => {
      const router = useRouter("q=ada");
      const layout = useColumnLayoutUrlState({ urlAdapter: router.urlAdapter });
      const state = useTableUrlState({ urlAdapter: router.urlAdapter });
      return { router, layout, state };
    });
    expect(result.current.state.search).toBe("ada");
    act(() => {
      result.current.router.go("q=bea&colHide=email");
    });
    expect(result.current.state.search).toBe("bea");
    expect(result.current.layout.layout.hidden).toEqual(["email"]);
    act(() => {
      result.current.state.setSortLevels([{ key: "name", dir: "desc" }]);
    });
    expect(result.current.router.search).toContain("sort=name%3A");
    expect(result.current.router.search).toContain("colHide=email");
  });

  it("tells a part of the table that kept its props", () => {
    const Sort = memo(function Sort({
      urlAdapter,
    }: {
      readonly urlAdapter: UrlStateAdapter;
    }) {
      return (
        <output>{useTableUrlState({ urlAdapter }).sortLevels[0]?.key}</output>
      );
    });
    function Table() {
      const router = useRouter("sortBy=name");
      const urlAdapter = useResolvedAdapter(router.urlAdapter, true);
      return (
        <>
          <button
            type="button"
            onClick={() => {
              router.go("sortBy=age");
            }}
          >
            Go
          </button>
          <Sort urlAdapter={urlAdapter} />
        </>
      );
    }
    render(<Table />);
    expect(screen.getByRole("status")).toHaveTextContent("name");
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(screen.getByRole("status")).toHaveTextContent("age");
  });

  it("still warns about two tables that write the same keys", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    renderHook(() => {
      const { urlAdapter } = useRouter();
      useTableUrlState({ urlAdapter });
      useTableUrlState({ urlAdapter });
    });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("urlKey"));
  });
});

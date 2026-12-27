import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createMemoryAdapter,
  getHistoryAdapter,
  resetHistoryAdapter,
  useResolvedAdapter,
} from "./adapter";

afterEach(() => {
  resetHistoryAdapter();
  window.history.replaceState(null, "", "/");
});

describe("useResolvedAdapter", () => {
  // `enabled: false` means "this hook is not syncing", so writes must land in
  // memory whoever supplied the adapter. Resolving the caller's adapter first
  // let a disabled hook write straight to the real URL.
  it("ignores an explicit adapter while disabled", () => {
    const explicit = createMemoryAdapter("");
    const { result } = renderHook(() => useResolvedAdapter(explicit, false));
    expect(result.current).not.toBe(explicit);

    result.current.setSearch("q=leaked");
    expect(explicit.getSearch()).toBe("");
  });

  it("reads and writes the explicit adapter while enabled", () => {
    const explicit = createMemoryAdapter("q=ada");
    const { result } = renderHook(() => useResolvedAdapter(explicit, true));
    expect(result.current.getSearch()).toBe("q=ada");
    result.current.setSearch("q=bea");
    expect(explicit.getSearch()).toBe("q=bea");
  });

  it("hands back one adapter that follows the newest explicit one", () => {
    const { result, rerender } = renderHook(
      ({ explicit }) => useResolvedAdapter(explicit, true),
      { initialProps: { explicit: createMemoryAdapter("q=ada") } }
    );
    const first = result.current;
    const heard = vi.fn();
    const stop = first.subscribe(heard);

    const next = createMemoryAdapter("q=bea");
    rerender({ explicit: next });
    expect(result.current).toBe(first);
    expect(first.getSearch()).toBe("q=bea");
    expect(heard).toHaveBeenCalledTimes(1);

    next.setSearch("q=cleo");
    expect(heard).toHaveBeenCalledTimes(2);
    stop();
    next.setSearch("q=dora");
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it("uses the shared history adapter in a browser with no explicit adapter", () => {
    const { result } = renderHook(() => useResolvedAdapter(undefined, true));
    expect(result.current).toBe(getHistoryAdapter());
  });

  it("keeps one memory adapter across renders while disabled", () => {
    const explicit = createMemoryAdapter("");
    const { result, rerender } = renderHook(() =>
      useResolvedAdapter(explicit, false)
    );
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});

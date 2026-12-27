import * as env from "@adapttable/core/binding";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ColumnLayoutState } from "./useColumnLayout";
import {
  type LayoutStorage,
  useColumnLayoutStorageState,
} from "./useColumnLayoutStorageState";

function fakeStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  const storage: LayoutStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
  return { storage, store };
}

const LAYOUT: ColumnLayoutState = {
  hidden: ["email"],
  order: [],
  pinned: { name: "start" },
  widths: { name: 220 },
  names: { name: "Account owner" },
};

describe("useColumnLayoutStorageState", () => {
  it("falls back to the default layout when storage is empty", () => {
    const { storage } = fakeStorage();
    const { result } = renderHook(() =>
      useColumnLayoutStorageState({
        storageKey: "t",
        storage,
        defaultColumnLayout: { hidden: ["email"] },
      })
    );
    expect(result.current.layout.hidden).toEqual(["email"]);
  });

  it("round-trips a layout through storage", () => {
    const { storage, store } = fakeStorage();
    const { result } = renderHook(() =>
      useColumnLayoutStorageState({ storageKey: "t", storage })
    );
    act(() => result.current.onLayoutChange(LAYOUT));
    expect(result.current.layout).toEqual(LAYOUT);
    expect(JSON.parse(store.get("t")!)).toEqual(LAYOUT);
    // A fresh mount (new visit) restores the stored layout.
    const remount = renderHook(() =>
      useColumnLayoutStorageState({ storageKey: "t", storage })
    );
    expect(remount.result.current.layout).toEqual(LAYOUT);
  });

  it("removes the stored entry when the layout returns to the default", () => {
    const { storage, store } = fakeStorage({
      t: JSON.stringify(LAYOUT),
    });
    const { result } = renderHook(() =>
      useColumnLayoutStorageState({
        storageKey: "t",
        storage,
        defaultColumnLayout: { hidden: ["email"] },
      })
    );
    act(() =>
      result.current.onLayoutChange({
        hidden: ["email"],
        order: [],
        pinned: {},
        widths: {},
      })
    );
    expect(store.has("t")).toBe(false);
  });

  it("survives corrupted storage by falling back", () => {
    const { storage } = fakeStorage({ t: "{not json" });
    const { result } = renderHook(() =>
      useColumnLayoutStorageState({ storageKey: "t", storage })
    );
    expect(result.current.layout.hidden).toEqual([]);
  });

  it("drops malformed persisted shapes instead of crashing", () => {
    // An array where an object should be → warn + default.
    const arrayStore = fakeStorage({ cols: JSON.stringify([1, 2, 3]) });
    const arrayView = renderHook(() =>
      useColumnLayoutStorageState({
        storageKey: "cols",
        storage: arrayStore.storage,
      })
    );
    expect(arrayView.result.current.layout).toEqual({
      hidden: [],
      order: [],
      pinned: {},
      widths: {},
    });

    // Field-level garbage is dropped per field, valid parts kept.
    const mixedStore = fakeStorage({
      cols: JSON.stringify({
        hidden: ["ok", 42, null],
        order: "not-an-array",
        pinned: { a: "start", b: "sideways", c: 7 },
        widths: { a: 120, b: "wide", c: null },
        names: { a: "  Owner  ", b: "", c: 7 },
      }),
    });
    const mixedView = renderHook(() =>
      useColumnLayoutStorageState({
        storageKey: "cols",
        storage: mixedStore.storage,
      })
    );
    expect(mixedView.result.current.layout).toEqual({
      hidden: ["ok"],
      order: [],
      pinned: { a: "start" },
      widths: { a: 120 },
      names: { a: "Owner" },
    });
  });

  it("survives a throwing storage backend on write", () => {
    const storage: LayoutStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => undefined,
    };
    const { result } = renderHook(() =>
      useColumnLayoutStorageState({ storageKey: "t", storage })
    );
    act(() => result.current.onLayoutChange(LAYOUT));
    // State still updated even though persistence failed.
    expect(result.current.layout).toEqual(LAYOUT);
  });
});

describe("storage resolution", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    globalThis.localStorage.removeItem("default-t");
  });

  it("defaults to localStorage in the browser", () => {
    const { result } = renderHook(() =>
      useColumnLayoutStorageState({ storageKey: "default-t" })
    );
    act(() => result.current.onLayoutChange(LAYOUT));
    expect(JSON.parse(globalThis.localStorage.getItem("default-t")!)).toEqual(
      LAYOUT
    );
  });

  it("keeps the layout in memory under SSR (no storage at all)", () => {
    vi.spyOn(env, "safeLocalStorage").mockReturnValue(undefined);
    const { result } = renderHook(() =>
      useColumnLayoutStorageState({ storageKey: "ssr-t" })
    );
    act(() => result.current.onLayoutChange(LAYOUT));
    expect(result.current.layout).toEqual(LAYOUT);
    expect(globalThis.localStorage.getItem("ssr-t")).toBeNull();
  });
});

describe("useColumnLayoutStorageState — another storage key", () => {
  it("shows the new key's own layout, or the default when it has none", () => {
    const { storage, store } = fakeStorage({
      orders: JSON.stringify(LAYOUT),
    });
    const { result, rerender } = renderHook(
      ({ storageKey }) =>
        useColumnLayoutStorageState({
          storageKey,
          storage,
          defaultColumnLayout: { hidden: ["phone"] },
        }),
      { initialProps: { storageKey: "orders" } }
    );
    expect(result.current.layout).toEqual(LAYOUT);

    rerender({ storageKey: "people" });
    expect(result.current.layout.hidden).toEqual(["phone"]);
    expect(result.current.layout.widths).toEqual({});
    // Reading another key saves nothing under it.
    expect(store.has("people")).toBe(false);

    rerender({ storageKey: "orders" });
    expect(result.current.layout).toEqual(LAYOUT);
  });
});

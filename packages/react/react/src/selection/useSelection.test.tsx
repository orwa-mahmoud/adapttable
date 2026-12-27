import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";

import { offersAllMatching, useSelection } from "./useSelection";

interface Row {
  id: string;
}
const rows: Row[] = [{ id: "a" }, { id: "b" }, { id: "c" }];
const getId = (r: Row) => r.id;

describe("useSelection", () => {
  it("reports each change once while the table holds the selection", () => {
    const onSelectionChange = vi.fn<(ids: string[]) => void>();
    const { result } = renderHook(() =>
      useSelection({ rows, getId, onSelectionChange })
    );
    act(() => result.current.toggle("a"));
    expect(result.current.isSelected("a")).toBe(true);
    expect(onSelectionChange.mock.calls).toEqual([[["a"]]]);
  });

  it("starts empty with headerState none", () => {
    const { result } = renderHook(() => useSelection({ rows, getId }));
    expect(result.current.selectedCount).toBe(0);
    expect(result.current.headerState).toBe("none");
  });

  it("toggles a single id on and off", () => {
    const { result } = renderHook(() => useSelection({ rows, getId }));
    act(() => result.current.toggle("a"));
    expect(result.current.isSelected("a")).toBe(true);
    expect(result.current.headerState).toBe("some");
    act(() => result.current.toggle("a"));
    expect(result.current.isSelected("a")).toBe(false);
    expect(result.current.headerState).toBe("none");
  });

  it("toggleAll selects all visible, then clears on a second call", () => {
    const { result } = renderHook(() => useSelection({ rows, getId }));
    act(() => result.current.toggleAll());
    expect(result.current.selectedCount).toBe(3);
    expect(result.current.headerState).toBe("all");
    act(() => result.current.toggleAll());
    expect(result.current.selectedCount).toBe(0);
  });

  it("toggleGroupLeaves selects then deselects the group's leaf ids", () => {
    const { result } = renderHook(() => useSelection({ rows, getId }));
    act(() => result.current.toggleGroupLeaves(["a", "b"]));
    expect(result.current.isSelected("a")).toBe(true);
    expect(result.current.isSelected("b")).toBe(true);
    expect(result.current.isSelected("c")).toBe(false);
    expect(result.current.headerState).toBe("some");
    act(() => result.current.toggleGroupLeaves(["a", "b"]));
    expect(result.current.selectedCount).toBe(0);
  });

  it("replace takes the ids it is given in place of the selected ones", () => {
    const { result } = renderHook(() => useSelection({ rows, getId }));
    act(() => result.current.toggle("a"));
    act(() => result.current.replace(["b", "c"]));
    expect([...result.current.selectedIds]).toEqual(["b", "c"]);
    act(() => result.current.replace(undefined));
    expect(result.current.selectedCount).toBe(0);
  });

  it("offers every matching row once the page is selected and more exist", () => {
    const { result } = renderHook(() => useSelection({ rows, getId }));
    expect(offersAllMatching(result.current, 9)).toBe(false);
    act(() => result.current.toggleAll());
    expect(offersAllMatching(result.current, 9)).toBe(true);
    expect(offersAllMatching(result.current, rows.length)).toBe(false);
  });

  it("clear empties the selection", () => {
    const { result } = renderHook(() => useSelection({ rows, getId }));
    act(() => result.current.toggle("a"));
    act(() => result.current.clear());
    expect(result.current.selectedCount).toBe(0);
  });

  it("clears the selection when resetKey changes (but not on mount)", () => {
    const { result, rerender } = renderHook(
      ({ k }) => useSelection({ rows, getId, resetKey: k }),
      { initialProps: { k: "page1" } }
    );
    act(() => result.current.toggle("a"));
    expect(result.current.selectedCount).toBe(1);
    rerender({ k: "page2" });
    expect(result.current.selectedCount).toBe(0);
  });

  it("does not thrash state when resetKey is unchanged and selection is empty", () => {
    const { result, rerender } = renderHook(
      ({ k }) => useSelection({ rows, getId, resetKey: k }),
      { initialProps: { k: "same" } }
    );
    const before = result.current.selectedIds;
    rerender({ k: "same" });
    expect(result.current.selectedIds).toBe(before);
  });

  it("a controlled preselection survives a StrictMode mount", () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ k }) =>
        useSelection({
          rows,
          getId,
          resetKey: k,
          selectedIds: ["a"],
          onSelectionChange: onChange,
        }),
      { initialProps: { k: "page1" }, wrapper: StrictMode }
    );
    // StrictMode's doubled mount effect must NOT request a clear.
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.selectedCount).toBe(1);
    // A REAL reset-key change still requests one.
    rerender({ k: "page2" });
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it("an uncontrolled selection made before a StrictMode re-render is kept", () => {
    const { result, rerender } = renderHook(
      ({ k }) => useSelection({ rows, getId, resetKey: k }),
      { initialProps: { k: "page1" }, wrapper: StrictMode }
    );
    act(() => result.current.toggle("a"));
    rerender({ k: "page1" });
    expect(result.current.selectedCount).toBe(1);
    rerender({ k: "page2" });
    expect(result.current.selectedCount).toBe(0);
  });
});

describe("controlled selection", () => {
  const rows = [{ id: "a" }, { id: "b" }];
  const getId = (r: { id: string }) => r.id;

  it("reads from the controlled value and routes changes to onChange", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useSelection({
        rows,
        getId,
        selectedIds: ["a"],
        onSelectionChange: onChange,
      })
    );
    expect(result.current.isSelected("a")).toBe(true);
    expect(result.current.selectedCount).toBe(1);
    act(() => result.current.toggle("b"));
    // The hook does NOT mutate itself — it asks the parent.
    expect(onChange).toHaveBeenCalledWith(["a", "b"]);
    expect(result.current.isSelected("b")).toBe(false);
    act(() => result.current.toggle("a"));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("toggleAll and clear go through onChange in controlled mode", () => {
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useSelection({
        rows,
        getId,
        selectedIds: [],
        onSelectionChange: onChange,
      })
    );
    act(() => result.current.toggleAll());
    expect(onChange).toHaveBeenLastCalledWith(["a", "b"]);
    act(() => result.current.clear());
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("a resetKey change requests a clear from the parent", () => {
    const onChange = vi.fn();
    const { rerender } = renderHook(
      ({ resetKey }) =>
        useSelection({
          rows,
          getId,
          resetKey,
          selectedIds: ["a"],
          onSelectionChange: onChange,
        }),
      { initialProps: { resetKey: "k1" } }
    );
    rerender({ resetKey: "k2" });
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("a resetKey change with an already-empty selection asks nothing", () => {
    const onChange = vi.fn();
    const { rerender } = renderHook(
      ({ resetKey }) =>
        useSelection({
          rows,
          getId,
          resetKey,
          selectedIds: [],
          onSelectionChange: onChange,
        }),
      { initialProps: { resetKey: "k1" } }
    );
    rerender({ resetKey: "k2" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("toggle identity is permanently stable and never computes from a stale set", () => {
    // A memoized row holds the FIRST render's toggle; with parent-applied
    // controlled updates, sequential toggles must accumulate, not drop.
    let applied: string[] = [];
    const onChange = (ids: string[]) => {
      applied = ids;
      rerender({ selectedIds: ids });
    };
    const { result, rerender } = renderHook(
      ({ selectedIds }) =>
        useSelection({ rows, getId, selectedIds, onSelectionChange: onChange }),
      { initialProps: { selectedIds: [] as string[] } }
    );
    const heldToggle = result.current.toggle;
    act(() => heldToggle("a"));
    expect(applied).toEqual(["a"]);
    // The held (first-render) toggle must see the updated set.
    act(() => heldToggle("b"));
    expect(applied).toEqual(["a", "b"]);
    expect(result.current.toggle).toBe(heldToggle);
  });

  it("selectAllMatching widens the scope; any mutation narrows it back", () => {
    const { result } = renderHook(() => useSelection({ rows, getId }));
    act(() => result.current.toggleAll());
    expect(result.current.allMatching).toBe(false);
    act(() => result.current.selectAllMatching());
    expect(result.current.allMatching).toBe(true);
    // Deselecting one row leaves a concrete id set — scope narrows.
    act(() => result.current.toggle("a"));
    expect(result.current.allMatching).toBe(false);
  });

  it("a resetKey change also drops the all-matching scope", () => {
    const { result, rerender } = renderHook(
      ({ resetKey }) => useSelection({ rows, getId, resetKey }),
      { initialProps: { resetKey: "k1" } }
    );
    act(() => result.current.toggleAll());
    act(() => result.current.selectAllMatching());
    rerender({ resetKey: "k2" });
    expect(result.current.allMatching).toBe(false);
    expect(result.current.selectedCount).toBe(0);
  });

  it("resets all-matching even when no concrete ids were selected", () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ resetKey }) =>
        useSelection({ rows, getId, resetKey, onSelectionChange: onChange }),
      { initialProps: { resetKey: "first-query" } }
    );
    act(() => result.current.selectAllMatching());
    expect(result.current.allMatching).toBe(true);
    expect(result.current.selectedCount).toBe(0);
    rerender({ resetKey: "second-query" });
    expect(result.current.allMatching).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("retires all-matching when the source loses across-page selection", () => {
    const { result, rerender } = renderHook(
      ({ acrossPages }) => useSelection({ rows, getId, acrossPages }),
      { initialProps: { acrossPages: true } }
    );
    act(() => result.current.toggle("a"));
    act(() => result.current.selectAllMatching());
    rerender({ acrossPages: false });
    expect(result.current.allMatching).toBe(false);
    expect(result.current.isSelected("a")).toBe(true);
    act(() => result.current.selectAllMatching());
    expect(result.current.allMatching).toBe(false);
    rerender({ acrossPages: true });
    expect(result.current.allMatching).toBe(false);
  });
});

describe("useSelection when selection is off", () => {
  it("reads no row id and keeps no visible ids", () => {
    const getId = vi.fn((row: { id: string }) => row.id);
    const rows = Array.from({ length: 5000 }, (_, index) => ({
      id: String(index),
    }));
    const { result } = renderHook(() =>
      useSelection({ rows, getId, enabled: false })
    );
    expect(getId).not.toHaveBeenCalled();
    expect(result.current.visibleIds).toEqual([]);
  });
});

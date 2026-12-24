import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useStartingSelection } from "./useStartingSelection";

const selected = (...ids: string[]) => ({ selectedIds: new Set(ids) });

describe("useStartingSelection", () => {
  it("tells the host the rows that start selected, once", () => {
    const heard = vi.fn();
    const { rerender } = renderHook(
      ({ ids }: { ids: string[] }) => {
        // A handler written inline is another function on every render.
        useStartingSelection(selected(...ids), false, (next) => {
          heard(next);
        });
      },
      { initialProps: { ids: ["a", "b"] } }
    );
    expect(heard.mock.calls).toEqual([[["a", "b"]]]);

    rerender({ ids: ["a", "b", "c"] });
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("says nothing when the host holds the ids or no row starts selected", () => {
    const heard = vi.fn();
    renderHook(() => {
      useStartingSelection(selected("a"), true, heard);
      useStartingSelection(null, false, heard);
    });
    expect(heard).not.toHaveBeenCalled();
  });
});

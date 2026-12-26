/**
 * What the table says when the rows change, case by case.
 *
 * The resolver is pure so every case is checkable without rendering — including
 * the one that matters most and is easiest to get wrong: the FIRST settle, where
 * a table that has only just arrived must say nothing at all.
 */

import { defaultLabels } from "@adapttable/core/binding";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  resolveTableStatus,
  type TableStatusAnnouncementOptions,
  useTableStatusAnnouncement,
} from "./useTableStatusAnnouncement";

const base: TableStatusAnnouncementOptions = {
  labels: defaultLabels,
  total: 100,
  shown: 25,
  page: 1,
  limit: 25,
  paged: true,
};

/** Settle once to get a baseline signature, then settle again with changes. */
function change(
  from: Partial<TableStatusAnnouncementOptions>,
  to: Partial<TableStatusAnnouncementOptions>
): string {
  const first = resolveTableStatus({ ...base, ...from }, undefined);
  return resolveTableStatus({ ...base, ...to }, first.signature).announcement;
}

/** Names the column as its header does. */
const columnName = () => "Name";

describe("resolveTableStatus", () => {
  it("says nothing on the first settle", () => {
    expect(resolveTableStatus(base, undefined).announcement).toBe("");
  });

  it("says nothing when neither the sort nor the row set moved", () => {
    expect(change({}, {})).toBe("");
  });

  it("names the column and direction when a sort is applied", () => {
    expect(
      change({}, { sortLevels: [{ key: "name", dir: "asc" }], columnName })
    ).toBe("Sorted by Name, ascending");
  });

  it("names the new direction when a sort is reversed", () => {
    expect(
      change(
        { sortLevels: [{ key: "name", dir: "asc" }], columnName },
        { sortLevels: [{ key: "name", dir: "desc" }], columnName }
      )
    ).toBe("Sorted by Name, descending");
  });

  it("falls back to the column key when it has no text header", () => {
    expect(change({}, { sortLevels: [{ key: "name", dir: "asc" }] })).toBe(
      "Sorted by name, ascending"
    );
  });

  it("says the sort was removed", () => {
    expect(change({ sortLevels: [{ key: "name", dir: "asc" }] }, {})).toBe(
      "Sorting cleared"
    );
  });

  it("states the new count when a filter narrows the rows", () => {
    expect(change({}, { total: 87 })).toBe("Page 1 of 4. Showing 1–25 of 87");
  });

  it("leaves the empty case to the empty state, which announces itself", () => {
    // Every adapter renders its no-results panel as a `role="status"` region.
    // Saying the same words here would have a screen reader read them twice.
    expect(change({}, { total: 0 })).toBe("");
  });

  it("still names a sort that cleared the rows out", () => {
    expect(
      change(
        {},
        { total: 0, sortLevels: [{ key: "name", dir: "asc" }], columnName }
      )
    ).toBe("Sorted by Name, ascending");
  });

  it("states the page position when the user pages", () => {
    expect(change({}, { page: 3 })).toBe("Page 3 of 4. Showing 51–75 of 100");
  });

  it("leaves the page position out when the source does not page", () => {
    expect(change({ paged: false }, { paged: false, total: 87 })).toBe(
      "Showing 1–25 of 87"
    );
  });

  it("leaves the page position out when there is only one page", () => {
    expect(change({ limit: 500 }, { limit: 500, total: 87 })).toBe(
      "Showing 1–87 of 87"
    );
  });

  it("says both halves when a sort also moves the row set", () => {
    expect(
      change(
        {},
        {
          sortLevels: [{ key: "name", dir: "asc" }],
          columnName,

          total: 87,
        }
      )
    ).toBe("Sorted by Name, ascending. Page 1 of 4. Showing 1–25 of 87");
  });

  it("falls back to the rendered count when a source reports no limit", () => {
    expect(
      change({ limit: 0, paged: false }, { limit: 0, paged: false, total: 40 })
    ).toBe("Showing 1–25 of 40");
  });
});

/**
 * The hook, not the resolver. Both defects fixed here lived in the effect
 * wiring rather than in the message: the resolver was right every time.
 */
describe("useTableStatusAnnouncement", () => {
  it("clears the region on a silent settle, so the same message is heard twice", () => {
    const { result, rerender } = renderHook(
      (options: TableStatusAnnouncementOptions) =>
        useTableStatusAnnouncement(options),
      { initialProps: { ...base, total: 87 } }
    );
    // First settle is the table arriving — silent by design.
    expect(result.current).toBe("");

    rerender({ ...base, total: 50 });
    expect(result.current).toBe("Page 1 of 2. Showing 1–25 of 50");

    // No rows: the empty state owns that announcement, so this hook stays
    // quiet — and must ALSO let go of what it last said. Holding the old text
    // means the identical message below never reaches a screen reader, because
    // the DOM string never changes.
    rerender({ ...base, total: 0, shown: 0 });
    expect(result.current).toBe("");

    rerender({ ...base, total: 50 });
    expect(result.current).toBe("Page 1 of 2. Showing 1–25 of 50");
  });

  it("names every level of a sort by several columns", () => {
    const names: Record<string, string> = { name: "Name", age: "Age" };
    const { result, rerender } = renderHook(
      (sort: Partial<TableStatusAnnouncementOptions>) =>
        useTableStatusAnnouncement({
          ...base,
          columnName: (key) => names[key],
          ...sort,
        }),
      {
        initialProps: {
          sortLevels: [{ key: "name", dir: "asc" }],
          columnName,
        },
      }
    );
    const name = { key: "name", dir: "asc" } as const;
    rerender({ sortLevels: [name, { key: "age", dir: "asc" }] });
    expect(result.current).toBe(
      "Sorted by Name, ascending. Sorted by Age, ascending"
    );
    rerender({ sortLevels: [name, { key: "age", dir: "desc" }] });
    expect(result.current).toBe(
      "Sorted by Name, ascending. Sorted by Age, descending"
    );
    // The same levels in a new list keep the sentence standing.
    rerender({ sortLevels: [{ ...name }, { key: "age", dir: "desc" }] });
    expect(result.current).toBe(
      "Sorted by Name, ascending. Sorted by Age, descending"
    );
  });

  it("re-announces when only `shown` moves and the source reports no limit", () => {
    const { result, rerender } = renderHook(
      (options: TableStatusAnnouncementOptions) =>
        useTableStatusAnnouncement(options),
      {
        initialProps: {
          ...base,
          paged: false,
          limit: 0,
          shown: 25,
          total: 40,
        },
      }
    );
    expect(result.current).toBe("");

    // With no limit the bounds come from `shown`, so this moves the message
    // even though total, page and limit all stand still.
    rerender({ ...base, paged: false, limit: 0, shown: 40, total: 40 });
    expect(result.current).toBe("Showing 1–40 of 40");
  });
});

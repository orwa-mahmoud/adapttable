import { resetDevWarnings } from "@adapttable/core/binding";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import {
  NativeTable,
  type NativeTableProps,
  type Person,
  search,
} from "./nativeKit.test-utils";

const ROWS: readonly Person[] = [
  { id: "1", name: "Ada", team: "Core", age: 36, active: true, tags: [] },
  { id: "2", name: "Bob", team: "Web", age: 41, active: false, tags: [] },
];
const COLUMNS: ColumnDef<Person>[] = [
  { key: "name", header: "Name", sortable: true },
];

/** The table with exactly the features a test names. */
const table = (props: Partial<NativeTableProps> = {}) => (
  <NativeTable rows={ROWS} columns={COLUMNS} composes={[]} {...props} />
);

const warn = vi.fn<(message: string) => void>();
beforeEach(() => {
  resetDevWarnings();
  warn.mockReset();
  vi.spyOn(console, "warn").mockImplementation(warn);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("a table without search()", () => {
  it("draws no search field, and says what search() adds", () => {
    render(table({ searchPlaceholder: "Find people", searchDebounceMs: 50 }));

    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(warn).toHaveBeenCalledTimes(1);
    const said = warn.mock.calls[0]?.[0];
    expect(said).toContain("search()");
    expect(said).toContain("/search");
    expect(said).toContain("searchPlaceholder");
    expect(said).toContain("searchDebounceMs");
  });

  it("still shows the rows the address searches for, and says nothing", () => {
    render(table({ url: "q=Ada" }));

    expect(screen.getByText("Ada")).toBeInTheDocument();
    expect(screen.queryByText("Bob")).not.toBeInTheDocument();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("search()", () => {
  it("searches once typing rests for the table's own delay", () => {
    vi.useFakeTimers();
    render(table({ composes: [search()], searchDebounceMs: 50 }));

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "Bob" },
    });
    expect(screen.getByText("Ada")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(50);
    });
    expect(screen.queryByText("Ada")).not.toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
  });

  it("draws no field when the host turns it off", () => {
    render(table({ composes: [search()], searchable: false }));
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(warn).not.toHaveBeenCalled();
  });
});

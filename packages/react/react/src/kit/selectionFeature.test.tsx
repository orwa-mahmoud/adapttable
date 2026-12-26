import { resetDevWarnings } from "@adapttable/core/binding";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { selection as headlessSelection } from "../features/factories";
import type { TableFeature } from "../features/tableFeature";
import {
  bulkActions,
  NativeTable,
  type NativeTableProps,
  type Person,
  selection,
} from "./nativeKit.test-utils";

const ROWS: readonly Person[] = [
  { id: "1", name: "Ada", team: "Core", age: 36, active: true, tags: [] },
  { id: "2", name: "Bob", team: "Web", age: 41, active: false, tags: [] },
];
const COLUMNS: ColumnDef<Person>[] = [{ key: "name", header: "Name" }];
const ARCHIVE = { key: "archive", label: "Archive", onClick: () => undefined };

/** The table with exactly the features a test names. */
const table = (
  props: Partial<NativeTableProps> = {},
  features: readonly TableFeature<Person>[] = []
) => (
  <NativeTable rows={ROWS} columns={COLUMNS} composes={features} {...props} />
);

describe("a table's selection", () => {
  const warn = vi.fn<(message: string) => void>();
  beforeEach(() => {
    resetDevWarnings();
    warn.mockReset();
    vi.spyOn(console, "warn").mockImplementation(warn);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("is drawn with selection(), and marks the row it selects", () => {
    render(table({}, [selection()]));
    const [, first] = screen.getAllByRole("checkbox");
    fireEvent.click(first!);
    expect(first).toBeChecked();
    expect(first!.closest("tr")).toHaveAttribute("aria-selected", "true");
    expect(warn).not.toHaveBeenCalled();
  });

  it("selects a row by the id getId gives it", () => {
    const changed = vi.fn<(ids: readonly string[]) => void>();
    render(
      table({ onSelectionChange: changed }, [
        selection({ getId: (row: Person) => `person-${row.name}` }),
      ])
    );
    fireEvent.click(screen.getAllByRole("checkbox")[1]!);
    expect(changed).toHaveBeenCalledWith(["person-Ada"]);
  });

  it("is drawn once with bulkActions() beside it", () => {
    render(table({}, [bulkActions([ARCHIVE]), selection()]));
    expect(screen.getAllByRole("checkbox")).toHaveLength(ROWS.length + 1);
    expect(warn).not.toHaveBeenCalled();
  });

  it("names selection() when the ids come without it", () => {
    render(table({ selectedIds: [] }));
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("selection()");
    expect(warn.mock.calls[0]?.[0]).toContain("/selection");
    expect(warn.mock.calls[0]?.[0]).toContain("selectedIds");
  });

  it("names bulkActions() when the actions come without it", () => {
    render(table({ bulkActions: [ARCHIVE] }));
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("/bulk-actions");
  });

  it("needs the kit's feature for its checkboxes", () => {
    render(table({}, [headlessSelection()]));
    expect(warn.mock.calls[0]?.[0]).toContain("/selection");
  });

  it("asks for nothing in a table given none", () => {
    render(table());
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getAllByRole("row")[1]).not.toHaveAttribute("aria-selected");
    expect(warn).not.toHaveBeenCalled();
  });
});

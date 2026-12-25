import { resetDevWarnings } from "@adapttable/core/binding";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import { rowActions as headlessRowActions } from "../features/row-actions";
import { rowPinning as headlessRowPinning } from "../features/row-pinning";
import type { TableFeature } from "../features/tableFeature";
import {
  NativeTable,
  type NativeTableProps,
  type Person,
  rowActions,
  rowPinning,
} from "./nativeKit.test-utils";

const ROWS: readonly Person[] = [
  { id: "1", name: "Ada", team: "Core", age: 36, active: true, tags: [] },
];
const COLUMNS: ColumnDef<Person>[] = [{ key: "name", header: "Name" }];
const EDIT = { key: "edit", label: "Edit", onClick: () => undefined };

/** The table with exactly the features a test names. */
const table = (
  props: Partial<NativeTableProps> = {},
  features: readonly TableFeature<Person>[] = []
) => (
  <NativeTable rows={ROWS} columns={COLUMNS} composes={features} {...props} />
);

describe("a table's row actions", () => {
  const warn = vi.fn<(message: string) => void>();
  beforeEach(() => {
    resetDevWarnings();
    warn.mockReset();
    vi.spyOn(console, "warn").mockImplementation(warn);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("are drawn with rowActions()", () => {
    const onClick = vi.fn();
    render(table({}, [rowActions<Person>([{ ...EDIT, onClick }])]));
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
  });

  it("are drawn once beside the pins of rowPinning()", () => {
    render(table({}, [rowActions<Person>([EDIT]), rowPinning()]));
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Pin to top" })).toHaveLength(
      1
    );
  });

  it("are drawn for the pins alone", () => {
    render(table({ rowActionsLayout: "menu" }, [rowPinning()]));
    expect(screen.getByRole("list", { name: "Row actions" })).toHaveTextContent(
      "Pin to top"
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it("are named with their feature when it is missing", () => {
    render(table({ rowActions: [EDIT], rowActionsLayout: "menu" }));
    expect(
      screen.queryByRole("button", { name: "Edit" })
    ).not.toBeInTheDocument();
    expect(warn).toHaveBeenCalledTimes(1);
    const said = warn.mock.calls[0]?.[0];
    expect(said).toContain("rowActions()");
    expect(said).toContain("/row-actions");
    expect(said).toContain("rowActionsLayout");
  });

  it("need the kit's features, not the headless ones", () => {
    render(table({}, [headlessRowActions<Person>([EDIT])]));
    expect(warn.mock.calls[0]?.[0]).toContain("/row-actions");
  });

  it("need the kit's rowPinning() for the pins", () => {
    render(table({}, [headlessRowPinning()]));
    expect(warn.mock.calls[0]?.[0]).toContain("/row-pinning");
  });

  it("ask for nothing in a table given none", () => {
    render(table());
    expect(warn).not.toHaveBeenCalled();
  });
});

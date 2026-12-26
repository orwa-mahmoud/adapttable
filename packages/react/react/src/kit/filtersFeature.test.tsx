import { resetDevWarnings } from "@adapttable/core/binding";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import type { TableFeature } from "../features/tableFeature";
import {
  filters,
  NativeTable,
  type NativeTableProps,
  type Person,
} from "./nativeKit.test-utils";

const ROWS: readonly Person[] = [
  { id: "1", name: "Ada", team: "Core", age: 36, active: true, tags: [] },
];
const COLUMNS: ColumnDef<Person>[] = [{ key: "name", header: "Name" }];

/** The table with exactly the features a test names. */
const table = (
  props: Partial<NativeTableProps> = {},
  features: readonly TableFeature<Person>[] = []
) => (
  <NativeTable rows={ROWS} columns={COLUMNS} composes={features} {...props} />
);

const warn = vi.fn<(message: string) => void>();
beforeEach(() => {
  resetDevWarnings();
  warn.mockReset();
  vi.spyOn(console, "warn").mockImplementation(warn);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("a table without filters()", () => {
  it("draws no button for a form of the host's own, and says what filters() adds", () => {
    render(table({ filters: <p>My own fields</p> }));

    expect(
      screen.queryByRole("button", { name: "Filters" })
    ).not.toBeInTheDocument();
    expect(warn).toHaveBeenCalledTimes(1);
    const said = warn.mock.calls[0]?.[0];
    expect(said).toContain("filters()");
    expect(said).toContain("/filters");
  });

  it("says that a column's filter needs filters()", () => {
    render(
      table({ columns: [{ key: "name", header: "Name", filter: "text" }] })
    );
    expect(warn.mock.calls[0]?.[0]).toContain("column.filter");
  });

  it("says nothing when it was given no filters, or a filter type that names a column's totals", () => {
    render(
      table({
        columns: [
          { key: "name", header: "Name" },
          {
            key: "age",
            header: "Age",
            filter: "numberRange",
            aggregatable: true,
          },
        ],
      })
    );
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("filters()", () => {
  it("draws the button, which opens the form", () => {
    render(table({}, [filters(<p>My own fields</p>)]));

    expect(screen.queryByText("My own fields")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    expect(screen.getByText("My own fields")).toBeInTheDocument();
    expect(warn).not.toHaveBeenCalled();
  });

  it.each(["anchor", "wrap"] as const)(
    "opens and closes from one button in a popover it must %s",
    (popover) => {
      render(table({}, [filters(<p>My own fields</p>, popover)]));
      const button = screen.getByRole("button", { name: "Filters" });
      expect(button).toHaveAttribute("aria-expanded", "false");
      fireEvent.click(button);
      expect(button).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByRole("dialog", { name: "Filters" })).toBeVisible();
      fireEvent.click(button);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    }
  );

  it("opens a drawer from a button that says nothing of a popover", () => {
    render(table({}, [filters(<p>My own fields</p>, "anchor", "drawer")]));
    const button = screen.getByRole("button", { name: "Filters" });
    expect(button).not.toHaveAttribute("aria-expanded");
    fireEvent.click(button);
    expect(button).toHaveAttribute("data-open", "true");
  });
});

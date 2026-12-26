import { resetDevWarnings } from "@adapttable/core/binding";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ColumnDef } from "../columnDef";
import type { TableFeature } from "../features/tableFeature";
import { views } from "../views/views";
import {
  cards,
  NativeTable,
  type NativeTableProps,
  type Person,
} from "./nativeKit.test-utils";

const ROWS: readonly Person[] = [
  { id: "1", name: "Ada", team: "Core", age: 36, active: true, tags: [] },
  { id: "2", name: "Bob", team: "Web", age: 41, active: false, tags: [] },
];
const COLUMNS: ColumnDef<Person>[] = [
  { key: "name", header: "Name", sortable: true },
];

/** The table with exactly the features a test names. */
const table = (
  props: Partial<NativeTableProps> = {},
  features: readonly TableFeature<Person>[] = []
) => (
  <NativeTable rows={ROWS} columns={COLUMNS} composes={features} {...props} />
);

describe("a table without cards()", () => {
  const warn = vi.fn<(message: string) => void>();
  beforeEach(() => {
    resetDevWarnings();
    warn.mockReset();
    vi.spyOn(console, "warn").mockImplementation(warn);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("draws its rows in the table on a phone, and says what cards() adds", () => {
    render(table({ forceMobile: true, renderCard: () => <b>card</b> }));

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.queryByText("card")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Sort by")).not.toBeInTheDocument();
    expect(warn).toHaveBeenCalledTimes(1);
    const said = warn.mock.calls[0]?.[0];
    expect(said).toContain("cards()");
    expect(said).toContain("/cards");
    expect(said).toContain("renderCard");
    expect(said).toContain("forceMobile");
  });

  it("says that a column's card options need cards()", () => {
    render(
      table({ columns: [{ key: "name", header: "Name", hideOnMobile: true }] })
    );
    expect(warn.mock.calls[0]?.[0]).toContain("hideOnMobile");
  });

  it("says that the cards view needs cards()", () => {
    render(table({}, [views({ defaultMode: "cards" })]));
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(warn.mock.calls[0]?.[0]).toContain("cards()");
  });

  it("says nothing when it was given nothing for cards", () => {
    render(table({ forceMobile: false }));
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("the sort choice of cards()", () => {
  const names = () =>
    screen.getAllByText(/^(Ada|Bob)$/).map((name) => name.textContent);
  const choose = (value: string) => {
    fireEvent.change(screen.getByLabelText("Sort by"), { target: { value } });
  };
  const direction = () =>
    document.querySelector<HTMLButtonElement>(
      '[data-adapttable-part="sort-direction"]'
    )!;

  it("sorts, turns the sort round and takes it off", () => {
    render(table({ forceMobile: true, rows: [ROWS[1]!, ROWS[0]!] }, [cards()]));
    expect(names()).toEqual(["Bob", "Ada"]);
    expect(direction()).toBeDisabled();
    choose("name");
    expect(names()).toEqual(["Ada", "Bob"]);
    fireEvent.click(direction());
    expect(names()).toEqual(["Bob", "Ada"]);
    fireEvent.click(direction());
    expect(names()).toEqual(["Ada", "Bob"]);
    choose("");
    expect(names()).toEqual(["Bob", "Ada"]);
    expect(direction()).toBeDisabled();
  });
});

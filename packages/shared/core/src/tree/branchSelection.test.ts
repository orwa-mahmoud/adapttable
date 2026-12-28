import { describe, expect, it } from "vitest";

import { branchSelection } from "./branchSelection";
import { buildTreeEntries } from "./treeRows";

const ROWS = [
  { id: "src" },
  { id: "app", parent: "src" },
  { id: "main", parent: "app" },
  { id: "page", parent: "app" },
  { id: "lib", parent: "src" },
  { id: "readme" },
];

/** Ids in one order, to compare. */
const inOrder = (ids: readonly string[]) =>
  [...ids].sort((a, b) => a.localeCompare(b));

/** The tree with some branches open, over some selected ids. */
const read = (selected: string[], open = ["src", "app"]) =>
  branchSelection(
    buildTreeEntries({
      rows: ROWS,
      getRowId: (row) => row.id,
      getParentId: (row) => row.parent,
      expandedIds: new Set(open),
    }),
    new Set(selected)
  );

describe("selecting branches of a tree", () => {
  it("takes everything under a parent, open or folded", () => {
    const all = inOrder(["src", "app", "main", "page", "lib"]);
    expect(inOrder(read([]).toggled("src"))).toEqual(all);
    expect(inOrder(read([], []).toggled("src"))).toEqual(all);
    expect(read(all).toggled("src")).toEqual([]);
  });

  it("joins a parent with the last of its rows, and leaves with the first", () => {
    expect(inOrder(read(["main"]).toggled("page"))).toEqual([
      "app",
      "main",
      "page",
    ]);
    expect(
      inOrder(read(["src", "app", "main", "page", "lib"]).toggled("main"))
    ).toEqual(["lib", "page"]);
  });

  it("says when only some of a branch is selected", () => {
    const some = read(["main"]);
    expect(some.isPartlySelected("app")).toBe(true);
    expect(some.isPartlySelected("src")).toBe(true);
    expect(some.isPartlySelected("main")).toBe(false);
    expect(some.isPartlySelected("readme")).toBe(false);
    expect(some.headerState).toBe("some");
  });

  it("shows a parent selected when the host selected everything under it", () => {
    const read2 = read(["main", "page"]);
    expect(read2.isSelected("app")).toBe(true);
    expect(read2.isPartlySelected("app")).toBe(false);
    expect(read2.toggled("app")).toEqual([]);
  });

  it("shows a parent partly selected when rows arrive under its tick", () => {
    // "app" was ticked while it was the last of its branch; its rows came later.
    const tree = read(["app"]);
    expect(tree.isSelected("app")).toBe(false);
    expect(tree.isPartlySelected("app")).toBe(true);
    expect(tree.isPartlySelected("src")).toBe(true);
    // One more tick takes the rows that arrived.
    expect(inOrder(tree.toggled("app"))).toEqual(
      inOrder(["app", "main", "page"])
    );
    // A row with nothing under it goes by its own tick.
    expect(read(["readme"]).isSelected("readme")).toBe(true);
  });

  it("covers folded rows with select all", () => {
    expect(inOrder(read([], []).ids)).toEqual(
      inOrder(ROWS.map((row) => row.id))
    );
    expect(read(ROWS.map((row) => row.id)).headerState).toBe("all");
    expect(read([]).headerState).toBe("none");
  });

  it("ticks a row the tree does not hold on its own", () => {
    expect(read([]).toggled("other")).toEqual(["other"]);
  });
});

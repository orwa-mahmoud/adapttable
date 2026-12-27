/**
 * The tree model.
 *
 * A tree is declared by the data, not derived from values — so what these
 * cover is the shape a host can declare it in, what folding hides, and the two
 * things a tree gets wrong most often: selection over a folded subtree, and
 * filtering that orphans its matches.
 */
import { describe, expect, it } from "vitest";

import { gridRowAttributes } from "../focus/gridAria";
import {
  bodyRowEntries,
  buildTreeEntries,
  filterTreeRows,
  treeCardStyle,
  treeColumnKey,
  treeIndentStyle,
  treeRowAria,
  treeTableAria,
} from "./treeRows";

interface Node {
  id: string;
  name: string;
  parentId?: string;
  children?: Node[];
}
const NESTED: Node[] = [
  {
    id: "src",
    name: "src",
    children: [
      { id: "index", name: "index.ts" },
      {
        id: "lib",
        name: "lib",
        children: [{ id: "util", name: "util.ts" }],
      },
    ],
  },
  { id: "readme", name: "README.md" },
];
const FLAT: Node[] = [
  { id: "src", name: "src" },
  { id: "index", name: "index.ts", parentId: "src" },
  { id: "lib", name: "lib", parentId: "src" },
  { id: "util", name: "util.ts", parentId: "lib" },
  { id: "readme", name: "README.md" },
];
const getRowId = (row: Node) => row.id;
const shape = { getChildren: (row: Node) => row.children };

const build = (expanded: string[], extra = {}) =>
  buildTreeEntries<Node>({
    rows: NESTED,
    getRowId,
    expandedIds: new Set(expanded),
    ...shape,
    ...extra,
  });
const shown = (entries: ReturnType<typeof build>) =>
  entries.map((entry) => `${"  ".repeat(entry.level)}${entry.row.name}`);

describe("buildTreeEntries", () => {
  it("shows the roots and nothing folded away", () => {
    expect(shown(build([]))).toEqual(["src", "README.md"]);
  });

  it("opens one level at a time", () => {
    expect(shown(build(["src"]))).toEqual([
      "src",
      "  index.ts",
      "  lib",
      "README.md",
    ]);
    expect(shown(build(["src", "lib"]))).toEqual([
      "src",
      "  index.ts",
      "  lib",
      "    util.ts",
      "README.md",
    ]);
  });

  it("says which rows can open at all", () => {
    const [src, readme] = build([]);
    expect(src?.hasChildren).toBe(true);
    expect(readme?.hasChildren).toBe(false);
  });

  it("reads a flat table with a parent column the same way", () => {
    const entries = buildTreeEntries<Node>({
      rows: FLAT,
      getRowId,
      getParentId: (row) => row.parentId,
      expandedIds: new Set(["src", "lib"]),
    });
    expect(shown(entries)).toEqual([
      "src",
      "  index.ts",
      "  lib",
      "    util.ts",
      "README.md",
    ]);
  });

  it("reads each row's id a bounded number of times on a flat table", () => {
    // Children listed before their parents, as an export often orders them.
    const rows: Node[] = [];
    for (let parent = 0; parent < 40; parent += 1) {
      for (let child = 0; child < 20; child += 1) {
        rows.push({
          id: `p${parent}c${child}`,
          name: "",
          parentId: `p${parent}`,
        });
      }
    }
    for (let parent = 0; parent < 40; parent += 1) {
      rows.push({ id: `p${parent}`, name: "", parentId: "missing" });
    }
    let reads = 0;
    const entries = buildTreeEntries<Node>({
      rows,
      getRowId: (row) => {
        reads += 1;
        return row.id;
      },
      getParentId: (row) => row.parentId,
      expandedIds: new Set(["p0", "p39"]),
    });
    expect(entries.map((entry) => entry.key).slice(0, 3)).toEqual([
      "p0",
      "p0c0",
      "p0c1",
    ]);
    expect(entries).toHaveLength(40 + 40);
    expect(entries[0]?.descendantIds).toHaveLength(20);
    expect(reads).toBeLessThanOrEqual(rows.length * 2);
  });

  it("keeps a row whose parent is missing as a root, in source order", () => {
    const entries = buildTreeEntries<Node>({
      rows: [
        { id: "b", name: "b", parentId: "gone" },
        { id: "a", name: "a" },
        { id: "c", name: "c", parentId: "a" },
      ],
      getRowId,
      getParentId: (row) => row.parentId,
      expandedIds: new Set(["a"]),
    });
    expect(entries.map((entry) => entry.key)).toEqual(["b", "a", "c"]);
  });

  it("counts a whole subtree for selection, folded or not", () => {
    // Ticking a folder ticks what is inside it — including the part that is
    // currently folded away, which the reader still means to include.
    const [src] = build([]);
    expect(src?.descendantIds).toEqual(["index", "lib", "util"]);
  });

  it("carries each row's ancestry", () => {
    const entries = build(["src", "lib"]);
    const util = entries.find((e) => e.key === "util");
    expect(util?.path).toEqual(["src", "lib"]);
    expect(util?.level).toBe(2);
    expect(util?.parentId).toBe("lib");
    expect(util?.siblingIndex).toBe(0);
    expect(entries.find((entry) => entry.key === "lib")?.siblingIndex).toBe(1);
    expect(
      entries.find((entry) => entry.key === "src")?.parentId
    ).toBeUndefined();
  });

  it("treats a node with unloaded children as openable", () => {
    // A server tree knows there is more before the browser has it.
    const entries = buildTreeEntries<Node>({
      rows: [{ id: "remote", name: "remote" }],
      getRowId,
      expandedIds: new Set(),
      getChildren: () => undefined,
      hasChildren: () => true,
    });
    expect(entries[0]?.hasChildren).toBe(true);
    expect(entries[0]?.expanded).toBe(false);
  });

  it("marks a node whose children are on their way", () => {
    const entries = buildTreeEntries<Node>({
      rows: [{ id: "remote", name: "remote" }],
      getRowId,
      expandedIds: new Set(["remote"]),
      loadingIds: new Set(["remote"]),
      hasChildren: () => true,
    });
    expect(entries[0]?.loading).toBe(true);
  });
});

describe("filterTreeRows", () => {
  const filtered = (query: string) =>
    filterTreeRows<Node>({
      rows: NESTED,
      getChildren: (row) => row.children,
      withChildren: (row, children) => ({ ...row, children: [...children] }),
      match: (row) => row.name.includes(query),
    });

  it("keeps every ancestor of a match", () => {
    // Dropping the folders would leave the file with no path to it, and the
    // reader with a flat list — losing the one thing the tree was for.
    const kept = filtered("util");
    expect(kept.map((row) => row.id)).toEqual(["src"]);
    expect(kept[0]?.children?.[0]?.id).toBe("lib");
    expect(kept[0]?.children?.[0]?.children?.[0]?.id).toBe("util");
  });

  it("keeps a matching row even with nothing under it", () => {
    expect(filtered("README").map((row) => row.id)).toEqual(["readme"]);
  });

  it("keeps a matching branch whole", () => {
    const kept = filtered("");
    expect(kept).toHaveLength(2);
  });

  it("drops what leads nowhere", () => {
    expect(filtered("nothing-matches-this")).toEqual([]);
  });
});

describe("treeIndentStyle", () => {
  it("steps by the same amount grouping steps by", () => {
    expect(treeIndentStyle(0)).toEqual({});
    expect(treeIndentStyle(2)).toEqual({ paddingInlineStart: "3rem" });
  });
});

describe("treeCardStyle", () => {
  it("steps a card in by its depth, logically", () => {
    expect(treeCardStyle(0)).toEqual({});
    expect(treeCardStyle(2)).toEqual({ marginInlineStart: "2.5rem" });
  });
});

describe("treeColumnKey", () => {
  const columns = [
    { key: "name", header: "Name" },
    { key: "size", header: "Size" },
  ];

  it("falls back to the first column", () => {
    expect(treeColumnKey(columns)).toBe("name");
  });

  it("honours the column the host named", () => {
    expect(treeColumnKey(columns, "size")).toBe("size");
  });

  it("has no answer without columns", () => {
    expect(treeColumnKey([])).toBeUndefined();
  });
});

describe("bodyRowEntries", () => {
  const rows = [
    { row: { id: "a" }, index: 4, key: "a" },
    { row: { id: "b" }, index: 5, key: "b" },
  ];

  it("passes the windowed rows through when no tree is armed", () => {
    // The window's own indices survive: they address the source rows, and
    // cell navigation counts on them.
    expect(bodyRowEntries(rows)).toEqual([
      { row: { id: "a" }, index: 4, key: "a" },
      { row: { id: "b" }, index: 5, key: "b" },
    ]);
  });

  it("renders the tree's visible entries, renumbered by position", () => {
    const entries = buildTreeEntries({
      rows: NESTED,
      getRowId: (row) => row.id,
      getChildren: (row) => row.children,
      expandedIds: new Set(["src"]),
    });
    const body = bodyRowEntries(rows, { entries });
    expect(body.map((entry) => entry.key)).toEqual(
      entries.map((entry) => entry.key)
    );
    expect(body.map((entry) => entry.index)).toEqual([0, 1, 2, 3]);
    expect(body[1]?.treeEntry?.level).toBe(1);
    // The part a window draws keeps its place among them all.
    expect(
      bodyRowEntries(rows, { entries: entries.slice(2) }, 2).map(
        ({ key, index }) => [key, index]
      )
    ).toEqual(entries.slice(2).map(({ key }, offset) => [key, 2 + offset]));
  });
});

describe("treeTableAria", () => {
  it("makes the table a treegrid that counts every entry, as rows are indexed", () => {
    const entries = 4;
    expect(treeTableAria(entries)).toEqual({
      role: "treegrid",
      "aria-rowcount": entries,
    });
    // The last entry reads "row 4 of 4".
    expect(
      gridRowAttributes({ enabled: true, windowed: false }, entries - 1)
    ).toEqual({ "aria-rowindex": entries });
  });

  it("leaves a table whose rows are not a tree alone", () => {
    expect(treeTableAria(undefined)).toEqual({});
  });
});

describe("treeRowAria", () => {
  it("names a tree row's depth, open state and place among its siblings", () => {
    const [src, index, lib] = build(["src"]);
    expect(treeRowAria(src)).toEqual({
      "aria-level": 1,
      "aria-expanded": true,
      "aria-posinset": 1,
    });
    expect(treeRowAria(index)).toEqual({
      "aria-level": 2,
      "aria-expanded": undefined,
      "aria-posinset": 1,
    });
    expect(treeRowAria(lib)).toEqual({
      "aria-level": 2,
      "aria-expanded": false,
      "aria-posinset": 2,
    });
  });

  it("gives a row outside a tree nothing", () => {
    expect(treeRowAria(undefined)).toEqual({});
  });
});

it("reads a row whose parent is null as a root", () => {
  interface Folder {
    readonly id: string;
    readonly name: string;
    readonly parentId: string | null;
  }
  const folders: readonly Folder[] = [
    { id: "src", name: "src", parentId: null },
    { id: "index", name: "index.ts", parentId: "src" },
    { id: "readme", name: "README.md", parentId: null },
  ];
  const entries = buildTreeEntries<Folder>({
    rows: folders,
    getRowId: (row) => row.id,
    expandedIds: new Set(["src"]),
    getParentId: (row) => row.parentId,
  });
  expect(entries.map((entry) => [entry.level, entry.row.name])).toEqual([
    [0, "src"],
    [1, "index.ts"],
    [0, "README.md"],
  ]);
});

import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { act, fireEvent, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `treeData.test.tsx` suite: behaviour every React kit shows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function treeDataTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    interface Node {
      id: string;
      name: string;
      size: number;
      children?: Node[];
    }
    const ROWS: Node[] = [
      {
        id: "src",
        name: "src",
        size: 3,
        children: [
          { id: "index", name: "index.ts", size: 1 },
          {
            id: "lib",
            name: "lib",
            size: 2,
            children: [{ id: "util", name: "util.ts", size: 2 }],
          },
        ],
      },
      { id: "readme", name: "README.md", size: 1 },
    ];
    const COLS: ColumnDef<Node>[] = [
      { key: "name", header: "Name", accessor: (r) => r.name },
      { key: "size", header: "Size", accessor: (r) => r.size },
    ];

    /**
     * Tree data through the table.
     *
     * A tree is declared by the data, so arming it is a matter of passing
     * `getChildren` — there is no mode to switch on, and without it the table is
     * the flat list it always was.
     */
    describe(`tree data (${kit.name})`, () => {
      const table = (extra?: Record<string, unknown>) =>
        render(
          <DataTable
            data={ROWS}
            columns={COLS}
            rowKey={(r) => r.id}
            urlSync={false}
            getChildren={(row: Node) => row.children}
            {...extra}
          />
        );
      /** The name a reader sees, without the decorative chevron beside it. */
      const names = () =>
        [...document.querySelectorAll('tbody [data-column-key="name"]')].map(
          (el) => {
            const clone = el.cloneNode(true) as HTMLElement;
            // Drop the chevron and the leaf's placeholder; the name stays, indented
            // inside the tree cell that wraps it.
            clone
              .querySelectorAll(
                '[data-adapttable-part="tree-toggle"], [data-adapttable-part="tree-spacer"]'
              )
              .forEach((node) => {
                node.remove();
              });
            return clone.textContent?.trim();
          }
        );
      const toggles = () =>
        document.querySelectorAll('[data-adapttable-part="tree-toggle"]');

      it("starts from the rows whose parent is null", () => {
        interface Folder {
          id: string;
          name: string;
          parentId: string | null;
        }
        const folders: Folder[] = [
          { id: "src", name: "src", parentId: null },
          { id: "index", name: "index.ts", parentId: "src" },
        ];
        render(
          <DataTable
            data={folders}
            columns={[{ key: "name", header: "Name" }]}
            rowKey={(row: Folder) => row.id}
            urlSync={false}
            getParentId={(row: Folder) => row.parentId}
          />
        );
        expect(names()).toEqual(["src"]);
        fireEvent.click(toggles()[0]!);
        expect(names()).toEqual(["src", "index.ts"]);
      });

      it("shows the roots folded", () => {
        table();
        expect(names()).toEqual(["src", "README.md"]);
      });

      describe("selecting rows", () => {
        /** The box of a row, by its name; the header's comes first. */
        const box = (name?: string) => {
          const at = name === undefined ? 0 : names().indexOf(name) + 1;
          return screen.getAllByRole<HTMLInputElement>("checkbox", {
            name: /^Select (all|row)/,
          })[at]!;
        };
        /** The ids the host was last told of. */
        function select(extra?: Record<string, unknown>) {
          const onSelectionChange = vi.fn<(ids: string[]) => void>();
          table({
            forceMobile: false,
            defaultExpandedIds: ["src", "lib"],
            features: [kit.features.selection({ onSelectionChange })],
            ...extra,
          });
          return () =>
            [...(onSelectionChange.mock.lastCall?.[0] ?? [])].sort((a, b) =>
              a.localeCompare(b)
            );
        }

        it("takes every row the tree shows with select all", () => {
          const selected = select({ defaultExpandedIds: ["src"] });
          fireEvent.click(box());
          expect(selected()).toEqual(["index", "lib", "readme", "src"]);
          expect(box("lib")).toBeChecked();
        });

        it("ticks one row at a time by default", () => {
          const selected = select();
          fireEvent.click(box("src"));
          expect(selected()).toEqual(["src"]);
          expect(box("lib")).not.toBeChecked();
        });

        it("ticks a branch with its parent, and marks a parent of some", () => {
          const selected = select({ selectDescendants: true });
          fireEvent.click(box("util.ts"));
          expect(selected()).toEqual(["lib", "util"]);
          expect(box("lib")).toBeChecked();
          expect(box("src")).toBePartiallyChecked();
          fireEvent.click(box("src"));
          expect(selected()).toEqual(["index", "lib", "src", "util"]);
          fireEvent.click(box("index.ts"));
          expect(selected()).toEqual(["lib", "util"]);
          expect(box("src")).toBePartiallyChecked();
        });

        it("takes the folded rows of a branch too", () => {
          const selected = select({
            selectDescendants: true,
            defaultExpandedIds: [],
          });
          fireEvent.click(box("src"));
          expect(selected()).toEqual(["index", "lib", "src", "util"]);
          fireEvent.click(box());
          expect(selected()).toEqual(["index", "lib", "readme", "src", "util"]);
        });
      });

      it("renders nothing tree-shaped without the prop", () => {
        render(
          <DataTable
            data={ROWS}
            columns={COLS}
            rowKey={(r) => r.id}
            urlSync={false}
          />
        );
        expect(toggles()).toHaveLength(0);
      });

      it("opens a node when its chevron is clicked", () => {
        table();
        fireEvent.click(toggles()[0]!);
        expect(names()).toEqual(["src", "index.ts", "lib", "README.md"]);
      });

      it("gives a chevron only to rows that have children", () => {
        table();
        // Two roots, one of them a leaf: one chevron, one spacer holding its place.
        expect(toggles()).toHaveLength(1);
        expect(
          document.querySelectorAll('[data-adapttable-part="tree-spacer"]')
        ).toHaveLength(1);
      });

      it("indents each level logically, so RTL mirrors it", () => {
        table();
        fireEvent.click(toggles()[0]!);
        const cells = [
          ...document.querySelectorAll<HTMLElement>(
            'tbody [data-adapttable-part="tree-cell"]'
          ),
        ];
        expect(cells[0]?.style.paddingInlineStart).toBe("");
        expect(cells[1]?.style.paddingInlineStart).toBe("1.5rem");
      });

      it("says whether a node is open, for a screen reader", () => {
        table();
        expect(toggles()[0]!.getAttribute("aria-expanded")).toBe("false");
        fireEvent.click(toggles()[0]!);
        // The row re-rendered, so read the chevron again rather than the stale one.
        const open = [...toggles()].find(
          (el) => el.getAttribute("aria-expanded") === "true"
        );
        expect(open).toBeDefined();
      });

      it("names each row's depth, open state and place for assistive tech", () => {
        table();
        fireEvent.click(toggles()[0]!);
        // A level and an open state are only read inside a treegrid.
        const grid = document.querySelector('[data-adapttable-part="table"]');
        expect(grid).toHaveAttribute("role", "treegrid");
        expect(Number(grid?.getAttribute("aria-rowcount"))).toBeGreaterThan(1);
        const aria = () =>
          [
            ...document.querySelectorAll('tbody [data-adapttable-part="row"]'),
          ].map((row) => [
            row.getAttribute("aria-level"),
            row.getAttribute("aria-expanded"),
            row.getAttribute("aria-posinset"),
          ]);
        expect(aria()).toEqual([
          ["1", "true", "1"],
          ["2", null, "1"],
          ["2", "false", "2"],
          ["1", null, "2"],
        ]);
      });

      it("lets the host hold the open set", () => {
        const onExpandedIdsChange = vi.fn();
        table({ expandedIds: [], onExpandedIdsChange });
        fireEvent.click(toggles()[0]!);
        expect(onExpandedIdsChange).toHaveBeenCalledExactlyOnceWith(["src"]);
        // Controlled: the table asked, and changed nothing itself.
        expect(names()).toEqual(["src", "README.md"]);
      });

      it("reads a flat table with a parent column the same way", () => {
        render(
          <DataTable
            data={[
              { id: "src", name: "src", size: 3 },
              { id: "index", name: "index.ts", size: 1, parentId: "src" },
            ]}
            columns={COLS}
            rowKey={(r: Node) => r.id}
            urlSync={false}
            getParentId={(row: Node & { parentId?: string }) => row.parentId}
            expandedIds={["src"]}
          />
        );
        expect(names()).toEqual(["src", "index.ts"]);
      });

      it("puts the chevron in the column the host names", () => {
        table({ treeColumn: "size" });
        const cell = document.querySelector(
          'tbody [data-adapttable-part="tree-cell"]'
        );
        expect(
          cell?.closest("[data-column-key]")?.getAttribute("data-column-key")
        ).toBe("size");
        // The second data cell of the first row: the column the host named.
        expect(cell?.closest("td")).toBe(
          document.querySelectorAll("tbody tr")[0]?.querySelectorAll("td")[1]
        );
      });
      it("keeps the hierarchy on cards, stepped in and foldable", () => {
        // A phone gets the same tree, not a flattened list: the card itself steps
        // in by its depth and carries the chevron that folds it.
        table({ forceMobile: true });
        expect(toggles()).toHaveLength(1);
        fireEvent.click(toggles()[0]!);
        // Every kit renders its own card element; all of them stamp the row index
        // on it, so that is the one selector that finds a card in nine kits.
        const cards = [
          ...document.querySelectorAll<HTMLElement>("[data-index]"),
        ];
        expect(cards).toHaveLength(4);
        expect(cards[0]?.style.marginInlineStart).toBe("");
        expect(cards[1]?.style.marginInlineStart).toBe("1.25rem");
      });
    });

    /**
     * Children fetched on demand.
     *
     * A server tree knows there is more before the browser does: `hasChildren`
     * draws the chevron, `onLoadChildren` fills the branch, and the node carries a
     * loading flag in between.
     */
    describe(`lazy-loaded children (${kit.name})`, () => {
      interface Lazy {
        id: string;
        name: string;
        children?: Lazy[];
      }
      const COLS_LAZY: ColumnDef<Lazy>[] = [
        { key: "name", header: "Name", accessor: (r) => r.name },
      ];

      function LazyTable({
        onLoad,
      }: Readonly<{ onLoad: (row: Lazy) => Promise<void> }>) {
        const [rows, setRows] = useState<Lazy[]>([{ id: "src", name: "src" }]);
        return (
          <DataTable
            data={rows}
            columns={COLS_LAZY}
            rowKey={(r) => r.id}
            urlSync={false}
            getChildren={(row) => row.children}
            // The browser has nothing under `src` yet; the host says there is.
            hasChildren={(row) => row.id === "src"}
            onLoadChildren={async (row) => {
              await onLoad(row);
              setRows([
                {
                  id: "src",
                  name: "src",
                  children: [{ id: "a", name: "a.ts" }],
                },
              ]);
            }}
          />
        );
      }

      const toggle = () =>
        document.querySelector<HTMLElement>(
          '[data-adapttable-part="tree-toggle"]'
        )!;

      it("draws a chevron for a branch that has not been fetched", () => {
        render(<LazyTable onLoad={() => Promise.resolve()} />);
        expect(toggle()).not.toBeNull();
        expect(toggle().getAttribute("aria-expanded")).toBe("false");
      });

      it("marks the node busy while it fetches, then shows what arrived", async () => {
        let settle: (() => void) | undefined;
        render(
          <LazyTable
            onLoad={() =>
              new Promise<void>((resolve) => {
                settle = resolve;
              })
            }
          />
        );
        fireEvent.click(toggle());
        // Open immediately, busy while the request is out — the reader is never
        // left clicking a chevron that seems to do nothing.
        expect(toggle().getAttribute("aria-expanded")).toBe("true");
        expect(toggle()).toHaveAttribute("data-loading");
        expect(toggle()).toHaveAttribute("aria-busy", "true");

        await act(async () => {
          settle?.();
          await Promise.resolve();
        });
        expect(toggle()).not.toHaveAttribute("data-loading");
        expect(
          document.querySelectorAll('tbody [data-column-key="name"]')
        ).toHaveLength(2);
      });

      it("closes a node whose fetch fails, so the next click retries", async () => {
        const onLoad = vi
          .fn<(row: Lazy) => Promise<void>>()
          .mockRejectedValueOnce(new Error("offline"))
          .mockResolvedValueOnce(undefined);
        render(<LazyTable onLoad={onLoad} />);
        fireEvent.click(toggle());
        await act(async () => {
          await Promise.resolve();
          await Promise.resolve();
        });
        expect(toggle().getAttribute("aria-expanded")).toBe("false");
        expect(toggle()).not.toHaveAttribute("data-loading");

        fireEvent.click(toggle());
        expect(onLoad).toHaveBeenCalledTimes(2);
        expect(toggle().getAttribute("aria-expanded")).toBe("true");
      });
    });
  });
}

/**
 * A tree that draws a window of its rows still states how many it has. For the
 * kits that draw the window themselves: Ant Design's virtual body is its own.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function windowedTreeTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  interface Node {
    id: string;
    name: string;
    children?: Node[];
  }
  const many = Array.from({ length: 200 }, (_, index): Node => ({
    id: `n${String(index)}`,
    name: `Node ${String(index)}`,
  }));
  return collectConformanceTests(({ it }) => {
    it("counts every row of a tree that draws a window of them", () => {
      render(
        <DataTable<Node>
          data={[{ id: "all", name: "All", children: many }]}
          columns={[{ key: "name", header: "Name" }]}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={false}
          paginationMode="infinite"
          getChildren={(row) => row.children}
          expandedIds={["all"]}
          features={[kit.features.virtualize()]}
        />
      );
      const drawn = document.querySelectorAll(
        'tbody [data-adapttable-part="row"]'
      );
      expect(drawn.length).toBeLessThan(200);
      // The branch and its 200 children.
      expect(
        document.querySelector('[data-adapttable-part="table"]')
      ).toHaveAttribute("aria-rowcount", "201");
    });
  });
}

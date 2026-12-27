import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { cards, selection, tree } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import {
  boxIn,
  find,
  isChecked,
  mountTable,
  settle,
  type VueKitTable,
} from "./harness";

/** A Vue kit as the shared suite for selecting a tree's rows drives it. */
export interface VueTreeSelectionKit extends VueKitTable {
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's selection factory. */
  readonly selection: typeof selection;
  /** The kit's tree factory. */
  readonly tree: typeof tree;
}

interface Row {
  id: string;
  children?: readonly Row[];
}

const ROWS: readonly Row[] = [
  {
    id: "src",
    children: [{ id: "lib", children: [{ id: "util" }] }, { id: "index" }],
  },
  { id: "readme" },
];

/** Whether assistive technology hears the box as partly checked. */
function isMixed(box: HTMLElement): boolean {
  return (
    (box instanceof HTMLInputElement && box.indeterminate) ||
    box.getAttribute("aria-checked") === "mixed"
  );
}

/**
 * The shared suite for selecting the rows of a tree: select all takes what the
 * tree shows, and `selectDescendants` ticks whole branches.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function treeSelectionTests(
  kit: VueTreeSelectionKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount(
      options: Readonly<{
        open: readonly string[];
        selectDescendants?: boolean;
        forceMobile?: boolean;
      }>
    ) {
      const onSelectionChange = vi.fn<(ids: string[]) => void>();
      const { root, unmount } = await mountTable(kit, {
        data: ROWS,
        columns: [{ key: "id", header: "Name" }],
        forceMobile: options.forceMobile ?? false,
        features: [
          kit.cards(),
          kit.selection({ onSelectionChange }),
          kit.tree<Row>({
            getChildren: (row) => row.children,
            defaultExpandedIds: options.open,
            selectDescendants: options.selectDescendants,
          }),
        ],
      });
      cleanup.push(unmount);
      const box = (id: string) => boxIn(find(root, `[data-row-id="${id}"]`));
      const press = async (target: HTMLElement) => {
        target.click();
        await settle();
      };
      return {
        root,
        box,
        tick: (id: string) => press(box(id)),
        tickAll: () => press(boxIn(root.querySelector("thead"))),
        /** The ids the host was last told of. */
        selected: () => new Set(onSelectionChange.mock.lastCall?.[0]),
      };
    }

    it("takes every row the tree shows with select all", async () => {
      const { box, tickAll, selected } = await mount({ open: ["src"] });
      await tickAll();
      expect(selected()).toEqual(new Set(["src", "lib", "index", "readme"]));
      expect(isChecked(box("lib"))).toBe(true);
    });

    it("ticks one row at a time by default", async () => {
      const { box, tick, selected } = await mount({ open: ["src", "lib"] });
      await tick("src");
      expect(selected()).toEqual(new Set(["src"]));
      expect(isChecked(box("lib"))).toBe(false);
      expect(isMixed(box("src"))).toBe(false);
    });

    for (const forceMobile of [false, true]) {
      const surface = forceMobile ? "cards" : "rows";
      it(`ticks a branch with its parent, and marks a parent of some, in ${surface}`, async () => {
        const { box, tick, selected } = await mount({
          open: ["src", "lib"],
          selectDescendants: true,
          forceMobile,
        });
        await tick("util");
        expect(selected()).toEqual(new Set(["lib", "util"]));
        expect(isChecked(box("lib"))).toBe(true);
        expect(isMixed(box("lib"))).toBe(false);
        expect(isMixed(box("src"))).toBe(true);
        await tick("src");
        expect(selected()).toEqual(new Set(["src", "lib", "util", "index"]));
        expect(isMixed(box("src"))).toBe(false);
        expect(isChecked(box("index"))).toBe(true);
        await tick("index");
        expect(selected()).toEqual(new Set(["lib", "util"]));
        expect(isMixed(box("src"))).toBe(true);
      });
    }

    it("takes the folded rows of a branch too", async () => {
      const { tick, tickAll, selected } = await mount({
        open: [],
        selectDescendants: true,
      });
      await tick("src");
      expect(selected()).toEqual(new Set(["src", "lib", "util", "index"]));
      await tickAll();
      expect(selected()).toEqual(
        new Set(["src", "lib", "util", "index", "readme"])
      );
      await tickAll();
      expect(selected()).toEqual(new Set());
    });
  });
}

import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  commandPalette,
  filters,
  findInTable,
  headerFilters,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for the keyboard in a filter panel drives it. */
export interface VueFilterPanelFocusKit extends VueKitTable {
  /** The kit's command palette factory. */
  readonly commandPalette: typeof commandPalette;
  /** The kit's filters factory. */
  readonly filters: typeof filters;
  /** The kit's find factory. */
  readonly findInTable: typeof findInTable;
  /** The kit's header filters factory. */
  readonly headerFilters: typeof headerFilters;
}

/**
 * Opening a filter panel takes the keyboard into it, from the toolbar's button
 * and from a column's.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function filterPanelFocusTests(
  kit: VueFilterPanelFocusKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    /** Mounts a table whose palette holds one command, named after it. */
    async function mountPalette(name: string): Promise<HTMLElement> {
      const { root, unmount } = await mountTable(kit, {
        data: [{ id: "ada", name: "Ada" }],
        columns: [{ key: "name", header: "Name", sortable: true }],
        features: [
          kit.commandPalette({
            commands: [
              {
                key: name,
                label: `Only in the ${name}`,
                onSelect: () => undefined,
              },
            ],
          }),
        ],
      });
      cleanup.push(unmount);
      return root;
    }

    const panel = `[role="dialog"],${part("filters-panel")},${part("filters-popover")}`;
    for (const [from, trigger] of [
      ["the toolbar", part("filters-button")],
      ["a column", part("filter-header-trigger")],
    ] as const)
      it(`takes the keyboard into the panel ${from} opens`, async () => {
        const { root, unmount } = await mountTable(kit, {
          data: [{ id: "ada", name: "Ada" }],
          columns: [{ key: "name", header: "Name", filter: "text" }],
          features: [kit.filters(), kit.headerFilters()],
        });
        cleanup.push(unmount);
        const place = find(root, trigger);
        const button = place.matches("button") ? place : find(place, "button");
        button.focus();
        button.click();
        await settle();
        await vi.waitFor(() => {
          expect(
            [...document.querySelectorAll(panel)].some((open) =>
              open.contains(document.activeElement)
            )
          ).toBe(true);
        });
      });

    it("opens the palette over its drawer, and no find bar behind it", async () => {
      const { root, unmount } = await mountTable(kit, {
        data: [{ id: "ada", name: "Ada" }],
        columns: [{ key: "name", header: "Name", filter: "text" }],
        features: [
          kit.filters(undefined, { mode: "drawer" }),
          kit.commandPalette(),
          kit.findInTable(),
        ],
      });
      cleanup.push(unmount);
      const place = find(root, part("filters-button"));
      (place.matches("button") ? place : find(place, "button")).click();
      await settle();
      const drawer = await vi.waitFor(() =>
        find(document, part("filters-panel"))
      );
      const field = find(drawer, "input,button");
      field.focus();
      for (const key of ["f", "k"]) {
        field.dispatchEvent(
          new KeyboardEvent("keydown", {
            key,
            ctrlKey: true,
            bubbles: true,
            cancelable: true,
          })
        );
        await settle();
      }
      expect(root.querySelector(part("find-bar"))).toBeNull();
      await vi.waitFor(() => {
        expect(document.querySelectorAll(part("command-input"))).toHaveLength(
          1
        );
      });
    });

    for (const [place, answers] of [
      ["outside every table", "first"],
      ["in the second table", "second"],
    ] as const)
      it(`opens the ${answers} table's palette from a control ${place}`, async () => {
        const [, second] = [
          await mountPalette("first"),
          await mountPalette("second"),
        ];
        const beside = document.createElement("button");
        document.body.append(beside);
        cleanup.push(() => {
          beside.remove();
        });
        const held = answers === "first" ? beside : find(second, "button");
        held.focus();
        held.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "k",
            ctrlKey: true,
            bubbles: true,
            cancelable: true,
          })
        );
        await settle();
        await vi.waitFor(() => {
          expect(
            [...document.querySelectorAll<HTMLElement>(part("command-item"))]
              .map((item) => item.textContent?.trim())
              .filter((label) => label?.startsWith("Only in"))
          ).toEqual([`Only in the ${answers}`]);
        });
      });
  });
}

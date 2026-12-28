import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { cards, filters, rowReorder } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared class-name suite drives it. */
export interface VueClassNamesKit extends VueKitTable {
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's filters factory. */
  readonly filters: typeof filters;
  /** The kit's row reorder. */
  readonly rowReorder: typeof rowReorder;
}

interface Row {
  id: string;
  name: string;
}
const TABLE = {
  data: [
    { id: "ada", name: "Ada" },
    { id: "bea", name: "Bea" },
  ],
  columns: [{ key: "name" }],
};

/**
 * The app's own classes on the parts a kit draws for the filters and for a
 * row that moves.
 *
 * @param kit - The kit's table and features.
 * @returns The tests, in order.
 */
export function classNameHookTests(
  kit: VueClassNamesKit
): readonly ConformanceTest[] {
  /** The elements of a part, or what a library draws inside or around one. */
  const carries = (name: string, className: string) =>
    [...document.querySelectorAll(part(name))].some(
      (element) =>
        element.classList.contains(className) ||
        element.querySelector(`.${className}`) !== null ||
        element.closest(`.${className}`) !== null
    );
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    it("puts the app's classes on the filters drawer and its buttons", async () => {
      const { root, unmount } = await mountTable(kit, {
        ...TABLE,
        features: [
          kit.filters<Row>([{ key: "name", type: "text" }], { mode: "drawer" }),
        ],
        classNames: {
          filtersPanel: "app-panel",
          filtersDrawer: "app-drawer",
          filtersClear: "app-clear",
          filtersClose: "app-close",
          filtersDone: "app-done",
        },
      });
      cleanup.push(unmount);
      find(root, part("filters-button")).click();
      await vi.waitFor(() => find(document, part("filters-panel")));
      await settle();
      expect(carries("filters-panel", "app-panel")).toBe(true);
      expect(carries("filters-panel", "app-drawer")).toBe(true);
      expect(carries("filters-clear", "app-clear")).toBe(true);
      expect(carries("filters-close", "app-close")).toBe(true);
      expect(carries("filters-done", "app-done")).toBe(true);
    });

    it("puts the app's classes on what moves a row", async () => {
      const classNames = {
        rowReorderHandle: "app-handle",
        rowReorderButtons: "app-buttons",
        rowReorderUp: "app-up",
        rowReorderDown: "app-down",
      };
      const { change, unmount } = await mountTable(kit, {
        ...TABLE,
        features: [kit.cards(), kit.rowReorder<Row>(vi.fn())],
        classNames,
      });
      cleanup.push(unmount);
      expect(carries("row-reorder-handle", "app-handle")).toBe(true);
      await change({ forceMobile: true });
      expect(carries("row-reorder-buttons", "app-buttons")).toBe(true);
      expect(carries("row-reorder-up", "app-up")).toBe(true);
      expect(carries("row-reorder-down", "app-down")).toBe(true);
    });
  });
}

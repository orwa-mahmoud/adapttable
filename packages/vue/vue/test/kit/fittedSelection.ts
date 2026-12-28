import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { fitColumns, selection } from "@adapttable/vue/features";
import { expect } from "vitest";

import { find, mountTable, part, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for a fitted table's checkbox drives it. */
export interface VueFittedSelectionKit extends VueKitTable {
  /** The kit's fit-columns factory. */
  readonly fitColumns: typeof fitColumns;
  /** The kit's selection factory. */
  readonly selection: typeof selection;
}

/**
 * The checkbox column of a table that fits its container asks for the room a
 * checkbox needs, in the header and in a row, so it never lies over the first
 * data column.
 *
 * @param kit - The kit's table and features.
 * @returns The tests, in order.
 */
export function fittedSelectionTests(
  kit: VueFittedSelectionKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("gives the checkbox its room in a table that fits its container", async () => {
      const { root, change, unmount } = await mountTable(kit, {
        data: [{ id: "1", name: "Ada" }],
        columns: [{ key: "name", header: "Name" }],
        features: [kit.selection(), kit.fitColumns()],
      });
      // jsdom has no layout: the width the cells ask for is what counts.
      const asked = () =>
        ["selection-header", "selection-cell"].map(
          (name) => find(root, part(name)).style.width
        );
      expect(asked()).toEqual(["48px", "48px"]);
      await change({ features: [kit.selection()] });
      expect(asked()).not.toContain("48px");
      unmount();
    });
  });
}

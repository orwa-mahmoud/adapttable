import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { grouping, selection } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import {
  boxIn,
  find,
  mountTable,
  part,
  settle,
  type VueKitTable,
} from "./harness";

/** A Vue kit as the shared suite for a grouped table's page drives it. */
export interface VueGroupedPageKit extends VueKitTable {
  /** The kit's grouping factory. */
  readonly grouping: typeof grouping;
  /** The kit's selection factory. */
  readonly selection: typeof selection;
}

interface Row {
  id: string;
  name: string;
  team: string;
}
const ROWS: readonly Row[] = Array.from({ length: 7 }, (_, index) => ({
  id: String(index),
  name: `Person ${String(index)}`,
  team: index % 2 ? "Core" : "Kits",
}));

/**
 * A grouped table is one page of every row: it offers no page size, and
 * select-all selects what is shown.
 *
 * @param kit - The kit's table and features.
 * @returns The tests, in order.
 */
export function groupedPageTests(
  kit: VueGroupedPageKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    it("offers a page size only while its rows are paged", async () => {
      const { root, change, unmount } = await mountTable(kit, {
        data: ROWS,
        columns: [{ key: "name", header: "Name" }],
        defaults: { limit: 5 },
        features: [],
      });
      cleanup.push(unmount);
      const rows = () => root.querySelectorAll("tbody [data-row-id]");
      expect(rows()).toHaveLength(5);
      expect(root.querySelector(part("rows-per-page"))).not.toBeNull();
      await change({ features: [kit.grouping<Row>("team")] });
      expect(rows()).toHaveLength(7);
      expect(root.querySelector(part("rows-per-page"))).toBeNull();
      expect(find(root, part("footer")).textContent).toContain("7");
    });

    it("selects every shown row with select-all", async () => {
      const onSelectionChange = vi.fn();
      const { root, unmount } = await mountTable(kit, {
        data: ROWS,
        columns: [{ key: "name", header: "Name" }],
        defaults: { limit: 5 },
        features: [
          kit.grouping<Row>("team"),
          kit.selection({ onSelectionChange }),
        ],
      });
      cleanup.push(unmount);
      boxIn(root.querySelector("thead")).click();
      await settle();
      expect(new Set(onSelectionChange.mock.lastCall?.[0])).toEqual(
        new Set(ROWS.map((row) => row.id))
      );
    });
  });
}

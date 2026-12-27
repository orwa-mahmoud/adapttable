import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { cards, rowReorder } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared row-move suite drives it. */
export interface VueReorderKit extends VueKitTable {
  /** The kit's `cards`. */
  readonly cards: typeof cards;
  /** The kit's row reorder. */
  readonly rowReorder: typeof rowReorder;
}

interface Row {
  id: string;
  name: string;
}

/**
 * A host that declares `rowReorder()` with another handler, as a template does
 * for each list it shows, hears the next move on that handler.
 *
 * @param kit - The kit's table and features.
 * @returns The tests, in order.
 */
export function reorderHandlerTests(
  kit: VueReorderKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("tells the handler the host declares now of a move", async () => {
      const first = vi.fn();
      const second = vi.fn();
      const declare = (moved: typeof first) => [
        kit.cards(),
        kit.rowReorder<Row>((from, to, row) => moved(from, to, row.id)),
      ];
      const { root, change, unmount } = await mountTable(kit, {
        data: [
          { id: "ada", name: "Ada" },
          { id: "bea", name: "Bea" },
        ],
        columns: [{ key: "name" }],
        forceMobile: true,
        features: declare(first),
      });
      await change({ features: declare(second) });
      const down = find(root, part("row-reorder-down"));
      (down.querySelector("button") ?? down).click();
      await settle();
      expect(second).toHaveBeenCalledExactlyOnceWith(0, 1, "ada");
      expect(first).not.toHaveBeenCalled();
      unmount();
    });
  });
}

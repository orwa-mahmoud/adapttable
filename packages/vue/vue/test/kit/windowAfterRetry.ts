import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { virtualize } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for a window after a retry drives it. */
export interface VueWindowKit extends VueKitTable {
  /** The kit's `virtualize`. */
  readonly virtualize: typeof virtualize;
}

const ROWS = Array.from({ length: 300 }, (_, index) => ({
  id: `r${String(index)}`,
  name: `Person ${String(index)}`,
}));
const BOX = 400;
const ROW = 56;

/**
 * A long list in a scroll box, whose load failed once: the rows that come back
 * stand in a new scroll box, and scrolling it still draws the rows it reaches.
 *
 * @param kit - The kit's table and window feature.
 * @returns The tests, in order.
 */
export function windowAfterRetryTests(
  kit: VueWindowKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });
    it("draws the rows a reader scrolls to after a failed load is retried", async () => {
      // jsdom lays nothing out: the scroll box is 400 px tall, a row 56.
      const height = vi
        .spyOn(HTMLElement.prototype, "offsetHeight", "get")
        .mockImplementation(function (this: HTMLElement) {
          return this.dataset.adapttablePart === "scroll-box" ? BOX : ROW;
        });
      cleanup.push(() => {
        height.mockRestore();
      });
      const { root, change, unmount } = await mountTable(kit, {
        data: ROWS,
        columns: [{ key: "name" }],
        paginationMode: "infinite",
        defaults: { limit: 300 },
        maxHeight: BOX,
        features: [kit.virtualize({ maxHeight: BOX })],
      });
      cleanup.push(unmount);
      const scrollTo = async (row: number) => {
        const box = find(root, part("scroll-box"));
        box.scrollTop = row * ROW;
        box.dispatchEvent(new Event("scroll"));
        await settle();
      };
      const drawn = (id: string) =>
        root.querySelector(`tbody [data-row-id="${id}"]`);
      await scrollTo(100);
      expect(drawn("r100")).not.toBeNull();

      await change({ error: new Error("offline") });
      expect(root.querySelector(part("scroll-box"))).toBeNull();
      await change({ error: null });
      await scrollTo(200);
      expect(drawn("r200")).not.toBeNull();
    });
  });
}

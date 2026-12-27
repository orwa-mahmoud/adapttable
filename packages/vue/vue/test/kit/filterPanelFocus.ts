import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { filters, headerFilters } from "@adapttable/vue/features";
import { expect, vi } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for the keyboard in a filter panel drives it. */
export interface VueFilterPanelFocusKit extends VueKitTable {
  /** The kit's filters factory. */
  readonly filters: typeof filters;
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
  });
}

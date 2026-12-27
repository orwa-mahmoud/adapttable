import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { expect, vi } from "vitest";

import { find, mountTable, part, type VueKitTable } from "./harness";

/** A Vue kit whose alert is loaded on demand, as this suite drives it. */
export interface VueStateOnDemandKit extends VueKitTable {
  /** The selector of the library's alert. */
  readonly alert: string;
}

/**
 * The shared suite for a failed load's alert on demand: one element says the
 * failure from the first moment, and the library's alert arrives inside it.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function stateOnDemandTests(
  kit: VueStateOnDemandKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("says a failed load at once, and draws the kit's alert in the same element", async () => {
      const refetch = vi.fn();
      const { root, unmount } = await mountTable(kit, {
        data: [],
        columns: [{ key: "name", header: "Name" }],
        error: new Error("offline"),
        refetch,
      });
      try {
        const said = find(root, part("error"));
        const text = said.querySelector("strong")?.textContent ?? "";
        expect(said.getAttribute("role")).toBe("alert");
        await vi.waitFor(() =>
          expect(said.querySelector(kit.alert)).not.toBeNull()
        );
        expect(find(root, part("error"))).toBe(said);
        expect(said.textContent).toContain(text);
        expect(root.querySelectorAll('[role="alert"]')).toHaveLength(1);
        find(root, part("retry-button")).click();
        expect(refetch).toHaveBeenCalledOnce();
      } finally {
        unmount();
      }
    });
  });
}

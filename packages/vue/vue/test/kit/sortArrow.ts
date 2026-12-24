import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { expect } from "vitest";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

interface Row {
  id: string;
  name: string;
  amount: number;
}

const ROWS: readonly Row[] = [
  { id: "ada", name: "Ada", amount: 4 },
  { id: "bea", name: "Bea", amount: 6 },
];

/**
 * What a sortable header shows of the sort, for a reader who sees it: an
 * arrow that differs for a column sorted up, sorted down and not sorted.
 *
 * @param kit - The kit's table.
 * @returns The tests, in order.
 */
export function sortArrowTests(kit: VueKitTable): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("draws which way a column is sorted", async () => {
      const { root } = await mountTable(kit, {
        data: ROWS,
        columns: [
          { key: "name", header: "Name", sortable: true },
          { key: "amount", header: "Amount", sortable: true },
        ],
        rowKey: (row: Row) => row.id,
        urlSync: false,
      });
      const button = (key: string): HTMLElement =>
        find(root, `th[data-column-key="${key}"] ${part("sort-button")}`);
      const drawn = (key: string): string => {
        const arrow = button(key).querySelector<SVGElement>("svg");
        // The direction is said by `aria-sort`; the drawing stays silent.
        expect(arrow?.closest("[aria-hidden='true']")).not.toBeNull();
        return [...(arrow?.querySelectorAll("path") ?? [])]
          .map((path) => path.getAttribute("d"))
          .join();
      };
      const rest = drawn("name");

      button("name").click();
      await settle();
      const ascending = drawn("name");
      button("name").click();
      await settle();
      const descending = drawn("name");

      expect(descending).not.toBe(ascending);
      expect(descending).not.toBe(rest);
      expect(drawn("amount")).toBe(rest);
    });
  });
}

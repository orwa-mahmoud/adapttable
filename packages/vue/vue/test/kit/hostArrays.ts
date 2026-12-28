import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { expect } from "vitest";
import { ref } from "vue";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

interface Row {
  id: string;
  name: string;
  amount: number;
}

function drawnIds(root: Element): (string | null)[] {
  return [...root.querySelectorAll("tbody [data-row-id]")].map((row) =>
    row.getAttribute("data-row-id")
  );
}

/**
 * A host that keeps its rows and columns in `ref([])` and changes the arrays
 * themselves, as Vue code does.
 *
 * @param kit - The kit's table.
 * @returns The tests, in order.
 */
export function hostArrayTests(kit: VueKitTable): readonly ConformanceTest[] {
  return collectConformanceTests(({ it }) => {
    it("follows a host that adds and removes rows in its own array", async () => {
      const rows = ref<Row[]>([
        { id: "ada", name: "Ada", amount: 4 },
        { id: "bea", name: "Bea", amount: 6 },
      ]);
      const { root, unmount } = await mountTable(kit, {
        data: rows.value,
        columns: [{ key: "name" }, { key: "amount" }],
      });

      rows.value.push({ id: "cy", name: "Cy", amount: 1 });
      await settle();
      expect(drawnIds(root)).toEqual(["ada", "bea", "cy"]);

      rows.value.splice(0, 1);
      await settle();
      expect(drawnIds(root)).toEqual(["bea", "cy"]);

      rows.value[0] = { id: "dee", name: "Dee", amount: 9 };
      await settle();
      expect(drawnIds(root)).toEqual(["dee", "cy"]);
      unmount();
    });

    it("sorts by a column the host added to its own array", async () => {
      const columns = ref([{ key: "name", header: "Name", sortable: true }]);
      const { root, unmount } = await mountTable(kit, {
        data: [
          { id: "ada", name: "Ada", amount: 4 },
          { id: "bea", name: "Bea", amount: 1 },
        ],
        columns: columns.value,
      });

      columns.value.push({ key: "amount", header: "Amount", sortable: true });
      await settle();
      find(root, `th[data-column-key="amount"] ${part("sort-button")}`).click();
      await settle();
      expect(drawnIds(root)).toEqual(["bea", "ada"]);
      unmount();
    });
  });
}

import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  findInTable,
  nestedTable,
  rowActions,
} from "@adapttable/vue/features";
import { expect } from "vitest";
import { h } from "vue";

import { find, mountTable, part, settle, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for a table inside a row drives it. */
export interface VueNestedTablesKit extends VueKitTable {
  /** The kit's find factory. */
  readonly findInTable: typeof findInTable;
  /** The kit's nested table factory. */
  readonly nestedTable: typeof nestedTable;
  /** The kit's row actions factory. */
  readonly rowActions: typeof rowActions;
}

interface Row {
  id: string;
}
const ROWS: readonly Row[] = [{ id: "a" }, { id: "b" }, { id: "c" }];
const COLUMNS = [{ key: "id", header: "Name" }];

/**
 * A table inside a row keeps to itself, and so does the one around it, even
 * where their rows share ids.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function nestedTablesTests(
  kit: VueNestedTablesKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    /** A table whose first row the reader opened onto another one. */
    async function mount(inner: readonly unknown[], outer: readonly unknown[]) {
      const { root, change, unmount } = await mountTable(kit, {
        data: ROWS,
        columns: COLUMNS,
        features: [
          ...outer,
          kit.nestedTable<Row>((row) =>
            row.id === "a"
              ? {
                  label: "Orders",
                  table: (defaults) =>
                    h(kit.DataTable, {
                      ...defaults,
                      data: ROWS,
                      columns: COLUMNS,
                      rowKey: (order: Row) => order.id,
                      forceMobile: false,
                      features: inner,
                    }),
                }
              : undefined
          ),
        ],
      });
      cleanup.push(unmount);
      find(root, '[data-row-id="a"] button[aria-expanded="false"]').click();
      await settle();
      const table = find(root, `${part("nested-table")} ${part("root")}`);
      const press = async (from: HTMLElement, key: string) => {
        from.focus();
        from.dispatchEvent(
          new KeyboardEvent("keydown", {
            key,
            ctrlKey: true,
            bubbles: true,
            cancelable: true,
          })
        );
        await settle();
      };
      return { root, change, table, press };
    }
    const bars = (root: HTMLElement) =>
      [...root.querySelectorAll(part("find-bar"))].map(
        (bar) => bar.closest(part("nested-table")) !== null
      );

    it("opens the find bar of the table the reader is in", async () => {
      const { root, table, press } = await mount(
        [kit.findInTable()],
        [kit.findInTable()]
      );
      table.tabIndex = -1;
      await press(table, "f");
      expect(bars(root)).toEqual([true]);
    });

    it("finds in the outer table from an inner one that has no find", async () => {
      const { root, table, press } = await mount([], [kit.findInTable()]);
      table.tabIndex = -1;
      await press(table, "f");
      expect(bars(root)).toEqual([false]);
    });

    it("goes on to the outer table's next row once a row is deleted", async () => {
      const actions = () =>
        kit.rowActions<Row>([
          { key: "archive", label: "Archive", onClick: () => undefined },
        ]);
      const { root, change, table } = await mount([actions()], [actions()]);
      const outer = (id: string) => {
        const row = [
          ...root.querySelectorAll<HTMLElement>(`[data-row-id="${id}"]`),
        ].find((candidate) => !table.contains(candidate));
        const button = row?.querySelector<HTMLElement>(part("action-button"));
        if (!button) throw new Error(`Missing the action of ${id}`);
        return button;
      };
      outer("b").focus();
      outer("b").click();
      await change({ data: ROWS.filter((row) => row.id !== "b") });
      await settle();
      expect(document.activeElement).toBe(outer("c"));
    });
  });
}

import type { QueryGroupRow, TableSource } from "@adapttable/core";
import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { useServerData } from "@adapttable/vue";
import type { editing, grouping, selection } from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { computed, defineComponent, h, type PropType } from "vue";

import {
  boxIn,
  find,
  isChecked,
  mountTable,
  part,
  settle,
  type VueKitTable,
} from "./harness";

/** A Vue kit as the shared suite for groups a server answers with drives it. */
export interface VueServerGroupsKit extends VueKitTable {
  /** The kit's cell editing factory. */
  readonly editing: typeof editing;
  /** The kit's grouping factory. */
  readonly grouping: typeof grouping;
  /** The kit's selection factory. */
  readonly selection: typeof selection;
}

interface Row {
  id: string;
  team: string;
  score: string;
}

const ADA: Row = { id: "ada", team: "Core", score: "3" };
const BEA: Row = { id: "bea", team: "Core", score: "4" };

/**
 * Groups a server answers with: their rows arrive inside them, and the answer
 * holds no other rows.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function serverGroupsTests(
  kit: VueServerGroupsKit
): readonly ConformanceTest[] {
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });

    async function mount(groups: readonly QueryGroupRow<Row>[]) {
      const onCellEdit = vi.fn();
      const onSelectionChange = vi.fn<(ids: string[]) => void>();
      const Grouped = defineComponent({
        inheritAttrs: false,
        props: {
          groups: {
            type: Array as PropType<readonly QueryGroupRow<Row>[]>,
            required: true,
          },
        },
        setup(props, { attrs }) {
          const page = useServerData<Row>({
            rows: [],
            total: 250,
            supports: { grouping: true },
          });
          const source = computed((): TableSource<Row> => ({
            ...page.value,
            groups: props.groups,
          }));
          return () => h(kit.DataTable, { ...attrs, source: source.value });
        },
      });
      const { root, unmount } = await mountTable(
        { ...kit, DataTable: Grouped },
        {
          groups,
          columns: [
            { key: "id", header: "Name" },
            { key: "score", header: "Score", editable: true },
          ],
          features: [
            kit.grouping("team"),
            kit.selection({ onSelectionChange }),
            kit.editing(onCellEdit),
          ],
        }
      );
      cleanup.push(unmount);
      return { root, onCellEdit, onSelectionChange };
    }

    it("draws the groups of an answer that only counts them", async () => {
      const { root } = await mount([{ value: "Core", count: 250 }]);
      expect(root.querySelector(part("empty"))).toBeNull();
      expect(find(root, part("group-row")).textContent).toContain("250");
      // Its rows are still on the server, so there is none to select.
      expect(root.querySelector(part("group-select"))).toBeNull();
    });

    it("edits and selects a row that came inside its group", async () => {
      const { root, onCellEdit, onSelectionChange } = await mount([
        { value: "Core", count: 250, rows: [ADA, BEA] },
      ]);
      const row = find(root, '[data-row-id="bea"]');
      boxIn(find(row, part("selection-cell"))).click();
      await settle();
      expect(onSelectionChange).toHaveBeenLastCalledWith(["bea"]);
      expect(isChecked(boxIn(find(row, part("selection-cell"))))).toBe(true);

      find(row, part("edit-cell-activate")).dispatchEvent(
        new MouseEvent("dblclick", { bubbles: true })
      );
      await settle();
      const editor = find<HTMLInputElement>(
        row,
        '[data-column-key="score"] input'
      );
      editor.value = "9";
      editor.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
      editor.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      );
      await settle();
      expect(onCellEdit).toHaveBeenCalledWith(BEA, "score", "9");
    });
  });
}

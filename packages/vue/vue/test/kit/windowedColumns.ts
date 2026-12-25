import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type {
  extraRows,
  grouping,
  rowActions,
  rowDetail,
  selection,
  virtualize,
} from "@adapttable/vue/features";
import { expect, vi } from "vitest";
import { h } from "vue";

import { find, mountTable, part, type VueKitTable } from "./harness";

/** A Vue kit as the shared suite for windowed columns drives it. */
export interface VueWindowedColumnsKit extends VueKitTable {
  readonly extraRows: typeof extraRows;
  readonly grouping: typeof grouping;
  readonly rowActions: typeof rowActions;
  readonly rowDetail: typeof rowDetail;
  readonly selection: typeof selection;
  readonly virtualize: typeof virtualize;
}

interface Row {
  id: string;
  team: string;
}

const ROWS: readonly Row[] = [
  { id: "a", team: "Core" },
  { id: "b", team: "Core" },
  { id: "c", team: "Design" },
];
const COLUMNS = [
  { key: "team", header: "Team", width: 120 },
  ...Array.from({ length: 30 }, (_, index) => ({
    key: `c${index}`,
    header: `Column ${index}`,
    width: 120,
  })),
];

/**
 * The shared suite for a wide table that draws the columns on screen: every
 * row, whatever it holds, spans as many columns as the header does.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function windowedColumnsTests(
  kit: VueWindowedColumnsKit
): readonly ConformanceTest[] {
  const windowed = () =>
    kit.virtualize({ maxHeight: 400, virtualizeColumns: true });
  const cases = {
    "groups and totals": {
      features: () => [
        kit.selection(),
        kit.grouping<Row>("team", {
          groupFooters: true,
          groupAggregates: () => ({ c1: 7 }),
        }),
        windowed(),
      ],
      parts: ["group-row", "group-footer-row", "summary-row"],
    },
    "an open detail, a note, row actions and totals": {
      features: () => [
        kit.selection(),
        kit.rowDetail<Row>(() => h("p", "Detail"), {
          defaultExpandedRowIds: ["a"],
        }),
        kit.rowActions<Row>([{ key: "open", label: "Open", onClick: vi.fn() }]),
        kit.extraRows([
          { key: "note", kind: "fullWidth", render: () => "A note" },
        ]),
        windowed(),
      ],
      parts: ["detail-row", "full-width-row", "actions-cell", "summary-row"],
    },
  };
  return collectConformanceTests(({ it, afterEach }) => {
    const cleanup: (() => void)[] = [];
    afterEach(() => {
      for (const stop of cleanup.splice(0)) stop();
    });
    for (const [name, { features, parts }] of Object.entries(cases))
      it(`fills every row while its columns are windowed: ${name}`, async () => {
        // jsdom lays nothing out: every box is 400 px wide and tall.
        for (const size of [
          "clientWidth",
          "offsetWidth",
          "offsetHeight",
        ] as const) {
          const box = vi
            .spyOn(HTMLElement.prototype, size, "get")
            .mockReturnValue(400);
          // Restored one by one: a kit's own setup still reads its spies.
          cleanup.push(() => {
            box.mockRestore();
          });
        }
        const { root, unmount } = await mountTable(kit, {
          data: ROWS,
          columns: COLUMNS,
          summaryRow: () => ({ c0: 14 }),
          features: features(),
        });
        cleanup.push(unmount);
        await vi.waitFor(() => find(root, part("column-spacer-end")));
        for (const drawn of parts)
          expect(root.querySelector(part(drawn)), drawn).not.toBeNull();
        const rows = [...root.querySelectorAll("tr")];
        const widths = rows.map((row) =>
          [...row.cells].reduce((total, cell) => total + cell.colSpan, 0)
        );
        const [header] = widths;
        expect(header).toBeLessThan(20);
        expect(widths).toEqual(widths.map(() => header));
      });
  });
}

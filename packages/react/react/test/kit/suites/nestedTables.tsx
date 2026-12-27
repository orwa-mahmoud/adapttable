import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ColumnDef } from "@adapttable/react";
import type { TableFeature } from "@adapttable/react/features";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = [
  { id: "1", name: "Ada" },
  { id: "2", name: "Bea" },
];
const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", editable: true, sortable: true },
];
const rowKey = (row: Row) => row.id;

/**
 * The shared suite for a table drawn in a row of another one. The two may hold
 * the same row ids, and share nothing.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function nestedTablesTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const {
    cellNavigation,
    editing,
    nestedTable,
    rowActions,
    rowDetail,
    rowReorder,
    selection,
  } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    const parts = (root: Element, name: string) => [
      ...root.querySelectorAll(`[data-adapttable-part="${name}"]`),
    ];
    const inner = (
      <DataTable<Row> data={ROWS} columns={COLUMNS} rowKey={rowKey} />
    );
    const open = { defaultExpandedRowIds: ["1"] };

    describe(`a table inside a row (${kit.name})`, () => {
      const ways: readonly (readonly [string, TableFeature<Row>])[] = [
        [
          "nestedTable()",
          nestedTable<Row>(() => ({ label: "In", table: () => inner }), open),
        ],
        ["rowDetail()", rowDetail<Row>(() => inner, open)],
      ];
      it.each(ways)(
        "takes none of the outer table's features, in %s",
        (_name, nested) => {
          const { container } = render(
            <DataTable<Row>
              data={ROWS}
              columns={COLUMNS}
              rowKey={rowKey}
              features={[
                selection({ defaultSelectedIds: ["1"] }),
                editing(vi.fn()),
                rowActions([{ key: "open", label: "Open", onClick: vi.fn() }]),
                rowReorder(vi.fn()),
                cellNavigation(),
                nested,
              ]}
            />
          );
          const roots = parts(container, "root");
          // Its row "1" is not the outer row "1", which is open.
          expect(roots).toHaveLength(2);
          const nestedRoot = roots[1]!;
          expect(parts(nestedRoot, "row")).toHaveLength(2);
          for (const name of [
            "selection-cell",
            "edit-cell-activate",
            "action-button",
            "row-reorder-handle",
            "expand-button",
            "detail-row",
          ])
            expect(parts(nestedRoot, name), name).toHaveLength(0);
          expect(
            nestedRoot.querySelectorAll("[data-grid-cell],[data-selected]")
          ).toHaveLength(0);
        }
      );
    });
  });
}

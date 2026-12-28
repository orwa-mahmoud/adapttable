import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ColumnDef } from "@adapttable/react";
import type { TableFeature } from "@adapttable/react/features";
import { act } from "@testing-library/react";
import type { ReactElement } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, vi } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  name: string;
  team: string;
}

const ROWS: Row[] = Array.from({ length: 200 }, (_, index) => ({
  id: String(index),
  name: `Person ${index}`,
  team: index < 100 ? "Red" : "Blue",
}));
const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name" },
  { key: "team", header: "Team" },
];
const rowKey = (row: Row) => row.id;

/**
 * The shared suite for a windowed list in the page a server sends.
 *
 * @param kit - The kit under test.
 * @param within - Wraps the table in what the kit needs around it.
 * @returns The tests, for the kit's runner to register.
 */
export function servedWindowTests(
  kit: ReactKitUnderTest,
  within: (table: ReactElement) => ReactElement = (table) => table
): readonly ConformanceTest[] {
  const { DataTable } = kit;
  const { cards, grouping, groupingPanel, virtualize } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    const drawn = (root: Element) =>
      root.querySelectorAll("[data-row-id]").length;

    describe(`a windowed list from a server (${kit.name})`, () => {
      const lists: readonly (readonly [
        string,
        boolean,
        TableFeature<Row>[],
      ])[] = [
        ["rows", false, [virtualize()]],
        ["cards", true, [virtualize(), cards()]],
        ["groups", false, [virtualize(), grouping("team")]],
        ["panel groups", false, [virtualize(), groupingPanel(["team"])]],
      ];
      it.each(lists)(
        "holds its first %s, and hydrates as it is",
        async (name, mobile, features) => {
          const table = within(
            <DataTable<Row>
              data={ROWS}
              columns={COLUMNS}
              rowKey={rowKey}
              paginationMode="infinite"
              defaults={{ limit: 200 }}
              forceMobile={mobile}
              features={features}
            />
          );
          const host = document.createElement("div");
          document.body.append(host);
          host.innerHTML = renderToString(table);
          expect(
            host.querySelector('[data-adapttable-part="group-row"]') !== null
          ).toBe(name.endsWith("groups"));
          const served = drawn(host);
          expect(served).toBeGreaterThan(3);
          expect(served).toBeLessThan(80);
          const wrong = vi.fn();
          const root = await act(() =>
            Promise.resolve(
              hydrateRoot(host, table, { onRecoverableError: wrong })
            )
          );
          try {
            expect(wrong).not.toHaveBeenCalled();
          } finally {
            act(() => root.unmount());
            host.remove();
          }
        }
      );
    });
  });
}

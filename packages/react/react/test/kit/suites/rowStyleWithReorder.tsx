import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `rowStyleWithReorder.test.tsx` suite: a host's own row style
 * beside row reorder, in every React kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function rowStyleWithReorderTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { rowReorder } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = [
      { id: "1", name: "Ada" },
      { id: "2", name: "Grace" },
    ];
    const COLUMNS: ColumnDef<Row>[] = [{ key: "name", header: "Name" }];

    describe(`a host's row style with row reorder (${kit.name})`, () => {
      it("keeps the row's own shadow and opacity while nothing is dragged", () => {
        render(
          <DataTable<Row>
            data={ROWS}
            columns={COLUMNS}
            rowKey={(row) => row.id}
            urlSync={false}
            forceMobile={false}
            rowStyle={(row) =>
              row.id === "1"
                ? { boxShadow: "0 0 4px red", opacity: 0.8 }
                : undefined
            }
            features={[rowReorder<Row>(() => undefined)]}
          />
        );
        const styled =
          document.querySelector<HTMLElement>('[data-row-id="1"]')!;
        const plain = document.querySelector<HTMLElement>('[data-row-id="2"]')!;
        expect(styled.style.boxShadow).toBe("0 0 4px red");
        expect(styled.style.opacity).toBe("0.8");
        expect(plain.style.boxShadow).toBe("");
        expect(plain.style.opacity).toBe("");
      });
    });
  });
}

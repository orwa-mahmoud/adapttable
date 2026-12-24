import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ColumnDef } from "@adapttable/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

const POINTER = { minWidth: "24px", minHeight: "24px" };

/**
 * The shared `rowToggleTargets.test.tsx` suite: a library's small glyph button
 * is under 24 px, so the kit widens the chevrons of a desktop table itself.
 * For the kits whose library button is not large enough by its stylesheet.
 *
 * @param kit - The kit under test.
 * @param groups - Whether the kit sizes a group's chevron too, rather than
 *   leaving it to the host's class.
 * @returns The tests, for the kit's runner to register.
 */
export function rowToggleTargetsTests(
  kit: ReactKitUnderTest,
  { groups }: { readonly groups: boolean }
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { collapsibleColumnGroups, columnGroups } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
      city: string;
      parent?: string;
    }
    const ROWS: Row[] = [
      { id: "1", name: "Ada", city: "London" },
      { id: "2", name: "Grace", city: "York", parent: "1" },
    ];
    const COLUMNS: ColumnDef<Row>[] = [
      { key: "name", header: "Name", group: "Person" },
      { key: "city", header: "City", group: "Person" },
    ];
    const mount = (
      props: Partial<Omit<Parameters<typeof DataTable<Row>>[0], "mode">>
    ) =>
      render(
        <DataTable<Row>
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={false}
          {...props}
        />
      );
    const part = (name: string) =>
      document.querySelector(`[data-adapttable-part="${name}"]`);

    describe(`the chevrons of a desktop table (${kit.name})`, () => {
      it("opens a branch from a 24 px target", () => {
        mount({ getParentId: (row) => row.parent });
        expect(part("tree-toggle")).toHaveStyle(POINTER);
      });

      it("folds a column group from a 24 px target", () => {
        mount({ features: [columnGroups(), collapsibleColumnGroups()] });
        expect(part("column-group-toggle")).toHaveStyle(POINTER);
      });

      if (groups) {
        it("folds a group of rows from a 24 px target", () => {
          mount({ groupBy: "city" });
          expect(part("group-toggle")).toHaveStyle(POINTER);
        });
      }
    });
  });
}

import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ColumnDef } from "@adapttable/react";

import type { ReactKitUnderTest } from "../kit";
import { expectPressArea, type PressedButton } from "../pressArea";

/**
 * The shared `rowToggleTargets.test.tsx` suite: a library's small glyph button
 * is under 24 px, so a chevron of a desktop table carries its own press area.
 *
 * @param kit - The kit under test.
 * @param library - What the library's own stylesheet does to the button.
 * @returns The tests, for the kit's runner to register.
 */
export function rowToggleTargetsTests(
  kit: ReactKitUnderTest,
  library: PressedButton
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
      document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

    describe(`the chevrons of a desktop table (${kit.name})`, () => {
      it("opens a branch from a 24 px target", () => {
        mount({ getParentId: (row) => row.parent });
        expectPressArea(part("tree-toggle"), library);
      });

      it("folds a column group from a 24 px target", () => {
        mount({ features: [columnGroups(), collapsibleColumnGroups()] });
        expectPressArea(part("column-group-toggle"), library);
      });

      it("folds a group of rows from a 24 px target", () => {
        mount({ groupBy: "city" });
        expectPressArea(part("group-toggle"), library);
      });
    });
  });
}

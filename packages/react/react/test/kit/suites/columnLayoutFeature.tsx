import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ColumnDef, ColumnLayoutState } from "@adapttable/react";
import { screen } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  name: string;
  team: string;
  note: string;
}

const ROWS: readonly Row[] = [
  { id: "1", name: "Ada", team: "Core", note: "On leave" },
  { id: "2", name: "Zoe", team: "Web", note: "New joiner" },
];
const COLS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name },
  { key: "team", header: "Team", accessor: (row) => row.team },
  { key: "note", header: "Note", accessor: (row) => row.note },
];
const LAYOUT: ColumnLayoutState = {
  hidden: ["note"],
  order: ["team", "name"],
  pinned: { team: "start" },
  widths: { name: 240 },
};

/**
 * The shared `columnLayout.test.tsx` suite: `columnLayout()` from a kit's
 * `/column-layout` entry applies the layout a table is given, in that kit's
 * own table and cards, and draws no control.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function columnLayoutFeatureTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { Table: DataTable, render } = kit;
  const { cards, columnLayout } = kit.features;

  function draw(
    layout: {
      readonly columnLayout?: ColumnLayoutState;
      readonly defaultColumnLayout?: Partial<ColumnLayoutState>;
    },
    mobile = false
  ) {
    render(
      <DataTable<Row>
        data={ROWS}
        columns={COLS}
        rowKey={(row) => row.id}
        urlSync={false}
        forceMobile={mobile}
        features={[cards(), columnLayout()]}
        {...layout}
      />
    );
  }

  /** The data columns the header draws, first to last. */
  const headerKeys = () => [
    ...new Set(
      [
        ...document.querySelectorAll<HTMLElement>("thead [data-column-key]"),
      ].map((cell) => cell.dataset.columnKey)
    ),
  ];
  const head = (key: string) =>
    document.querySelector<HTMLElement>(`thead [data-column-key="${key}"]`)!;
  const bodyCell = (text: string) => screen.getByText(text).closest("td")!;
  const part = (name: string) =>
    document.querySelector<HTMLElement>(`[data-adapttable-part="${name}"]`);

  return collectConformanceTests(({ describe, it }) => {
    describe(`columnLayout() (${kit.name})`, () => {
      it("leaves out the hidden column and draws the rest in the layout's order", () => {
        draw({ defaultColumnLayout: LAYOUT });

        expect(headerKeys()).toEqual(["team", "name"]);
        expect(screen.queryByText("On leave")).toBeNull();
        expect(screen.queryByText("Ada")).not.toBeNull();
      });

      it("pins the pinned column and no other", () => {
        draw({ defaultColumnLayout: LAYOUT });

        expect(Number.parseFloat(bodyCell("Core").style.insetInlineStart)).toBe(
          0
        );
        expect(bodyCell("Ada").style.insetInlineStart).toBe("");
      });

      it("gives a column the layout's width", () => {
        draw({ defaultColumnLayout: LAYOUT });

        expect(head("name").style.width).toBe("240px");
      });

      it("applies a controlled layout the same way", () => {
        draw({ columnLayout: LAYOUT });

        expect(headerKeys()).toEqual(["team", "name"]);
        expect(head("name").style.width).toBe("240px");
      });

      it("draws no columns menu and no resize handle", () => {
        draw({ defaultColumnLayout: LAYOUT });

        expect(part("column-menu-button")).toBeNull();
        expect(part("resize-handle")).toBeNull();
      });

      it("leaves the hidden column off the cards", () => {
        draw({ defaultColumnLayout: LAYOUT }, true);

        expect(screen.queryByText("Ada")).not.toBeNull();
        expect(screen.queryByText("Core")).not.toBeNull();
        expect(screen.queryByText("On leave")).toBeNull();
      });
    });
  });
}

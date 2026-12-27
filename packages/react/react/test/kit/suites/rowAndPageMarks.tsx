import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { fireEvent, screen } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

/**
 * The shared `rowAndPageMarks.test.tsx` suite: what tells a reader which rows
 * are selected and which page they are on, in every React kit.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function rowAndPageMarksTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  const { selection } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    interface Row {
      id: string;
      name: string;
    }
    const ROWS: Row[] = Array.from({ length: 30 }, (_, index) => ({
      id: String(index),
      name: `Person ${String(index)}`,
    }));
    const COLUMNS: ColumnDef<Row>[] = [{ key: "name", header: "Name" }];

    const drawTable = (mobile = false) =>
      render(
        <DataTable<Row>
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={mobile}
          paginationMode="paged"
          defaults={{ limit: 10 }}
          features={[selection()]}
        />
      );
    const marked = (part: string) =>
      [
        ...document.querySelectorAll(
          `[data-adapttable-part="${part}"][data-selected]`
        ),
      ].map((element) => /Person \d+/.exec(element.textContent ?? "")?.[0]);

    describe(`row and page marks (${kit.name})`, () => {
      it.each([
        ["row", false],
        ["card", true],
      ] as const)("marks the selected %s, and no other", (part, mobile) => {
        drawTable(mobile);
        expect(marked(part)).toEqual([]);
        fireEvent.click(
          screen.getAllByRole("checkbox", { name: "Select row" })[1]!
        );
        expect(marked(part)).toEqual(["Person 1"]);
      });

      it("marks one page as the current one", () => {
        drawTable();
        const current = () =>
          [...document.querySelectorAll('[aria-current="page"]')].map(
            (element) => element.textContent
          );
        expect(current()).toEqual(["1"]);
        fireEvent.click(
          screen.getByText("2", { selector: "button, button *, li *" })
        );
        expect(current()).toEqual(["2"]);
        expect(screen.getByText("Person 10")).toBeInTheDocument();
      });
    });
  });
}

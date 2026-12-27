import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import { type ColumnDef } from "@adapttable/react";
import { defaultLabels } from "@adapttable/react/adapter";
import { fireEvent, screen } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  name: string;
  team: string;
}

const ROWS: readonly Row[] = ["Core", "Web"].flatMap((team) =>
  [1, 2].map((place) => ({
    id: `${team}-${String(place)}`,
    name: `${team} person ${String(place)}`,
    team,
  }))
);
const COLUMNS: ColumnDef<Row>[] = [
  { key: "name", header: "Name", accessor: (row) => row.name },
  { key: "team", header: "Team", accessor: (row) => row.team },
];

/**
 * The shared suite for a phone's long groups: a list that shows some groups,
 * or some of a group's rows, offers the rest on a card of its own.
 *
 * @param kit - The kit under test.
 * @returns The tests, for the kit's runner to register.
 */
export function groupPagingCardsTests(
  kit: ReactKitUnderTest
): readonly ConformanceTest[] {
  const { DataTable, render } = kit;
  return collectConformanceTests(({ describe, it }) => {
    const mount = (paging: {
      readonly groupPageSize?: number;
      readonly groupRowPageSize?: number;
    }) => {
      render(
        <DataTable<Row>
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile
          groupBy="team"
          {...paging}
        />
      );
    };
    const people = () =>
      ROWS.filter((row) => screen.queryByText(row.name) !== null).map(
        (row) => row.id
      );

    describe(`long groups on a phone (${kit.name})`, () => {
      it("offers the next groups on a card, and draws their rows", () => {
        mount({ groupPageSize: 1 });
        expect(people()).toEqual(["Core-1", "Core-2"]);
        fireEvent.click(
          screen.getByRole("button", { name: defaultLabels.moreGroups(1) })
        );
        expect(people()).toEqual(["Core-1", "Core-2", "Web-1", "Web-2"]);
        expect(screen.queryByText(defaultLabels.moreGroups(1))).toBeNull();
      });

      it("offers the rest of one group, and leaves the other as it is", () => {
        mount({ groupRowPageSize: 1 });
        expect(people()).toEqual(["Core-1", "Web-1"]);
        fireEvent.click(
          screen.getAllByRole("button", {
            name: defaultLabels.moreRowsInGroup(1),
          })[0]!
        );
        expect(people()).toEqual(["Core-1", "Core-2", "Web-1"]);
      });
    });
  });
}

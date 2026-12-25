import {
  collectConformanceTests,
  type ConformanceTest,
} from "@adapttable/core/conformance";
import type { ColumnDef } from "@adapttable/react";
import { defaultLabels } from "@adapttable/react/adapter";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect } from "vitest";

import type { ReactKitUnderTest } from "../kit";

interface Row {
  id: string;
  team: string;
  status: string;
  amount: number;
}

const ROWS: readonly Row[] = [
  { id: "1", team: "Core", status: "Open", amount: 20 },
  { id: "2", team: "Core", status: "Done", amount: 40 },
  { id: "3", team: "Web", status: "Open", amount: 11 },
];

const COLUMNS: ColumnDef<Row>[] = [
  { key: "team", header: "Team", accessor: (row) => row.team },
  {
    key: "status",
    header: "Status",
    accessor: (row) => row.status,
    aggregatable: { operations: ["count"] },
  },
  {
    key: "amount",
    header: "Amount",
    accessor: (row) => row.amount,
    aggregatable: { operations: ["sum", "avg"], default: "sum" },
  },
];

const parts = (name: string) => [
  ...document.querySelectorAll(`[data-adapttable-part="${name}"]`),
];

/** The totals the first group shows, as a reader reads them. */
const totals = () =>
  [
    ...(parts("group-row")[0]?.querySelectorAll(
      '[data-adapttable-part="group-aggregate"]'
    ) ?? []),
  ].map((cell) => cell.textContent?.trim());

/**
 * The shared suite for the choices in the grouping panel: every kit's own
 * select adds a grouping column, adds a total and changes how one is counted,
 * and the table under it follows.
 *
 * @param kit - The kit under test.
 * @param choose - Opens the kit's select of that name and picks the option.
 * @returns The tests, for the kit's runner to register.
 */
export function groupingChoicesTests(
  kit: ReactKitUnderTest,
  choose: (name: string, option: string) => void
): readonly ConformanceTest[] {
  const { Table, render } = kit;
  const { cards, groupingPanel } = kit.features;
  return collectConformanceTests(({ describe, it }) => {
    function mount(mobile = false) {
      render(
        <Table<Row>
          data={ROWS}
          columns={COLUMNS}
          rowKey={(row) => row.id}
          urlSync={false}
          forceMobile={mobile}
          features={[cards(), groupingPanel<Row>(["team"])]}
        />
      );
    }

    describe(`choices in the ${kit.name} grouping panel`, () => {
      it("groups by the column the reader adds", async () => {
        mount();
        expect(parts("group-row")).toHaveLength(2);

        choose(defaultLabels.addGroupingColumn, "Status");

        await waitFor(() => {
          expect(parts("grouping-chip")).toHaveLength(2);
        });
        // Core holds an open and a done row, Web an open one.
        expect(parts("group-row")).toHaveLength(5);
      });

      it("groups the phone's cards by the column the reader adds", async () => {
        mount(true);
        choose(defaultLabels.addGroupingColumn, "Status");
        await waitFor(() => {
          expect(parts("grouping-chip")).toHaveLength(2);
        });
      });

      it("changes how a column is totalled", async () => {
        mount();
        expect(totals()).toEqual(["60"]);

        choose(defaultLabels.groupingAggregationFor("Amount"), "Average");

        await waitFor(() => {
          expect(totals()).toEqual(["30"]);
        });
      });

      it("adds a total, takes one away and brings the app's own back", async () => {
        mount();
        choose(defaultLabels.groupingAddAggregation, "Status");
        await waitFor(() => {
          expect(totals()).toEqual(["2", "60"]);
        });

        fireEvent.click(
          screen.getByRole("button", {
            name: defaultLabels.groupingRemoveAggregation("Amount"),
          })
        );
        await waitFor(() => {
          expect(totals()).toEqual(["2"]);
        });

        fireEvent.click(
          screen.getByRole("button", {
            name: defaultLabels.groupingRestoreAggregations,
          })
        );
        await waitFor(() => {
          expect(totals()).toEqual(["60"]);
        });
      });
    });
  });
}

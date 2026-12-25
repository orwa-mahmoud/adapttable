import { render } from "@testing-library/react";
import { expect, it } from "vitest";

import { groupFootersTests } from "../../react/test/kit/suites/groupFooters";
import { DataTable, kit } from "./data-table.test-utils";

for (const test of groupFootersTests(kit)) it(test.name, test.run);

it("closes each group of cards with a card for its total", () => {
  render(
    <DataTable
      data={[
        { id: "1", team: "Core", budget: 10 },
        { id: "2", team: "Core", budget: 30 },
        { id: "3", team: "Web", budget: 50 },
      ]}
      columns={[
        { key: "team", header: "Team" },
        { key: "budget", header: "Budget" },
      ]}
      rowKey={(row) => row.id}
      urlSync={false}
      forceMobile
      groupBy="team"
      groupAggregates={(rows) => ({
        budget: rows.reduce((sum, row) => sum + row.budget, 0),
      })}
      groupFooters
    />
  );
  const totals = [
    ...document.querySelectorAll('[data-adapttable-part="group-footer-card"]'),
  ];
  expect(totals.map((card) => card.textContent)).toEqual([
    expect.stringMatching(/^Core total.*40/),
    expect.stringMatching(/^Web total.*50/),
  ]);
  // The header owns the fold; the total only closes the group.
  expect(
    totals[0]!.querySelector('[data-adapttable-part="group-toggle"]')
  ).toBeNull();
});

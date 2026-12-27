import { createMemoryAdapter } from "@adapttable/react";
import { fireEvent, render } from "@testing-library/react";
import { expect, it } from "vitest";

import { pagerStandDownTests } from "../../react/test/kit/suites/pagerStandDown";
import { DataTable, kit } from "./data-table.test-utils";

for (const test of pagerStandDownTests(kit)) it(test.name, test.run);

it("moves on from the gap in a long list of pages", () => {
  const adapter = createMemoryAdapter("limit=1");
  render(
    <DataTable
      data={Array.from({ length: 20 }, (_, index) => ({
        id: String(index),
        name: `Name ${index}`,
      }))}
      columns={[{ key: "name", header: "Name" }]}
      rowKey={(row) => row.id}
      urlAdapter={adapter}
    />
  );
  const gaps = document.querySelectorAll(
    '[data-adapttable-part="page-ellipsis"]'
  );
  expect(gaps).toHaveLength(1);
  fireEvent.click(gaps[0]!);
  expect(adapter.getSearch()).toContain("page=6");
});

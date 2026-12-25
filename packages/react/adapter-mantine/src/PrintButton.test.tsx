import { expect, it } from "vitest";

import { printButtonTests } from "../../react/test/kit/suites/printButton";
import { DataTable, kit } from "./data-table.test-utils";
import { print } from "./print";
import { renderMantine } from "./test-utils";

for (const test of printButtonTests(kit)) it(test.name, test.run);

it("adds no toolbar button for a print action on its own", () => {
  renderMantine(
    <DataTable
      data={[{ id: "r1", name: "Ada" }]}
      columns={[{ key: "name", header: "Name" }]}
      rowKey={(row) => row.id}
      urlSync={false}
      features={[print(() => undefined)]}
    />
  );
  expect(
    document.querySelector('[data-adapttable-part="print-button"]')
  ).toBeNull();
});

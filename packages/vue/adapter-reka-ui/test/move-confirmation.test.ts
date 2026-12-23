import { it } from "vitest";

import { moveConfirmationTests } from "../../vue/test/kit/moveConfirmation";
import { DataTable } from "../src";
import { groupingPanel } from "../src/grouping-panel";
import { rowReorder } from "../src/row-reorder";

for (const test of moveConfirmationTests({
  DataTable,
  rowReorder,
  groupingPanel,
}))
  it(test.name, test.run);

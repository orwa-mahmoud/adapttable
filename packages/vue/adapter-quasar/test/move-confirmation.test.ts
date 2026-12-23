import { Quasar } from "quasar";
import { it } from "vitest";

import { moveConfirmationTests } from "../../vue/test/kit/moveConfirmation";
import { DataTable } from "../src";
import { groupingPanel } from "../src/grouping-panel";
import { rowReorder } from "../src/row-reorder";

for (const test of moveConfirmationTests({
  DataTable,
  rowReorder,
  groupingPanel,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

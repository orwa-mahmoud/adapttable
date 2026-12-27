import { Quasar } from "quasar";
import { it } from "vitest";

import { groupingTotalsTests } from "../../vue/test/kit/groupingTotals";
import { DataTable } from "../src";
import { groupingPanel } from "../src/grouping-panel";

for (const test of groupingTotalsTests({
  DataTable,
  groupingPanel,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

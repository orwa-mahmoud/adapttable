import { rowActionsControlKey } from "@adapttable/vue/adapter";
import { it } from "vitest";

import { lazyRowActionsTests } from "../../vue/test/kit/lazyRowActions";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import NaiveRowActions from "../src/NaiveRowActions.vue";
import { rowActions } from "../src/row-actions";
import { rowPinning } from "../src/row-pinning";

for (const test of lazyRowActionsTests({
  cards,
  name: "Naive UI",
  packageName: "@adapttable/naive-ui",
  DataTable,
  rowActions,
  rowPinning,
  controlKey: rowActionsControlKey(),
  RowActions: NaiveRowActions,
}))
  it(test.name, test.run);

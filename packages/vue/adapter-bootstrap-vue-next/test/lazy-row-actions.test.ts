import { rowActionsControlKey } from "@adapttable/vue/adapter";
import { describe, expect, it } from "vitest";

import { lazyRowActionsTests } from "../../vue/test/kit/lazyRowActions";
import { BvnRowActions } from "../src/BvnRowActions";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { rowActions } from "../src/row-actions";
import { rowPinning } from "../src/row-pinning";
import {
  rowActions as aggregatedRowActions,
  rowPinning as aggregatedRowPinning,
} from "../src/rows";

for (const test of lazyRowActionsTests({
  cards,
  name: "BootstrapVue Next",
  packageName: "@adapttable/bootstrap-vue-next",
  DataTable,
  rowActions,
  rowPinning,
  controlKey: rowActionsControlKey(),
  RowActions: BvnRowActions,
  install: () => undefined,
}))
  it(test.name, test.run);

describe("optional native row-action presentation", () => {
  it("keeps aggregate row exports on the native presentation factories", () => {
    expect(aggregatedRowActions).toBe(rowActions);
    expect(aggregatedRowPinning).toBe(rowPinning);
  });
});

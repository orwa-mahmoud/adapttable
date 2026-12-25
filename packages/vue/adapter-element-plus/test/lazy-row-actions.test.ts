import { rowActionsControlKey } from "@adapttable/vue/adapter";
import { ID_INJECTION_KEY, ZINDEX_INJECTION_KEY } from "element-plus";
import { describe, expect, it } from "vitest";

import { lazyRowActionsTests } from "../../vue/test/kit/lazyRowActions";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { ElementRowActions } from "../src/ElementRowActions";
import { rowActions } from "../src/row-actions";
import { rowPinning } from "../src/row-pinning";
import {
  rowActions as aggregatedRowActions,
  rowPinning as aggregatedRowPinning,
} from "../src/rows";

for (const test of lazyRowActionsTests({
  cards,
  name: "Element Plus",
  packageName: "@adapttable/element-plus",
  DataTable,
  rowActions,
  rowPinning,
  controlKey: rowActionsControlKey(),
  RowActions: ElementRowActions,
  install: (app) => {
    app.provide(ID_INJECTION_KEY, { prefix: 5100, current: 0 });
    app.provide(ZINDEX_INJECTION_KEY, { current: 0 });
  },
}))
  it(test.name, test.run);

describe("optional native row-action presentation", () => {
  it("keeps aggregate row exports on the native presentation factories", () => {
    expect(aggregatedRowActions).toBe(rowActions);
    expect(aggregatedRowPinning).toBe(rowPinning);
  });
});

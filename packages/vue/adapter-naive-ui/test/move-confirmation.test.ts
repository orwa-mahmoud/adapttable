import { it } from "vitest";

import { moveConfirmationTests } from "../../vue/test/kit/moveConfirmation";
import { DataTable } from "../src";
import { groupingPanel } from "../src/grouping-panel";
import { rowReorder } from "../src/row-reorder";

// jsdom has no scrolling, which the open list calls.
Element.prototype.scrollTo = () => undefined;

for (const test of moveConfirmationTests({
  DataTable,
  rowReorder,
  groupingPanel,
  openList: (trigger) =>
    trigger
      .closest('[data-adapttable-part="row-move-menu"]')
      ?.querySelector<HTMLElement>('input[role="combobox"]')
      ?.click(),
}))
  it(test.name, test.run);

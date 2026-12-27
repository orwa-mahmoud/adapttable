import { it } from "vitest";

import { moveConfirmationTests } from "../../vue/test/kit/moveConfirmation";
import { DataTable } from "../src";
import { groupingPanel } from "../src/grouping-panel";
import { rowReorder } from "../src/row-reorder";
import { pickOption } from "./mount";

for (const test of moveConfirmationTests({
  DataTable,
  rowReorder,
  groupingPanel,
  pick: pickOption,
  openList: (trigger) =>
    (
      trigger.querySelector<HTMLElement>('[role="combobox"]') ?? trigger
    ).dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        code: "Enter",
        bubbles: true,
        cancelable: true,
      })
    ),
}))
  it(test.name, test.run);

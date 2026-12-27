import { it } from "vitest";

import { refusedSelectionTests } from "../../vue/test/kit/refusedSelection";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { grouping } from "../src/grouping";
import { selection } from "../src/selection";

for (const test of refusedSelectionTests({
  selection,
  cards,
  DataTable,
  grouping,
}))
  it(test.name, test.run);

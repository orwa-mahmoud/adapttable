import { it } from "vitest";

import { groupedBodyTests } from "../../vue/test/kit/groupedBody";
import { DataTable } from "../src";
import { grouping } from "../src/grouping";
import { pinnedSummaryRows } from "../src/pinned-summary-rows";
import { selection } from "../src/selection";

for (const test of groupedBodyTests({
  DataTable,
  grouping,
  pinnedSummaryRows,
  selection,
}))
  it(test.name, test.run);

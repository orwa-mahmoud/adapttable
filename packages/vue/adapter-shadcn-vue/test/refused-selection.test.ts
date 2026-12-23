import { it } from "vitest";

import { refusedSelectionTests } from "../../vue/test/kit/refusedSelection";
import { DataTable } from "../src";
import { grouping } from "../src/grouping";

for (const test of refusedSelectionTests({ DataTable, grouping }))
  it(test.name, test.run);

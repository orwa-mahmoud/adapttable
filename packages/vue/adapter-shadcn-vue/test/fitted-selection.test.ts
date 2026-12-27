import { fitColumns } from "../src/fit-columns";
import { selection } from "../src/selection";
import { it } from "vitest";

import { fittedSelectionTests } from "../../vue/test/kit/fittedSelection";
import { DataTable } from "../src";

for (const test of fittedSelectionTests({
  DataTable,
  fitColumns,
  selection,
}))
  it(test.name, test.run);

import { it } from "vitest";

import { rowMenuTests } from "../../vue/test/kit/rowMenu";
import { DataTable } from "../src";
import { rowActions } from "../src/row-actions";

for (const test of rowMenuTests({
  DataTable,
  rowActions,
}))
  it(test.name, test.run);

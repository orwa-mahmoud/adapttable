import { it } from "vitest";

import { rowMenuTests } from "../../vue/test/kit/rowMenu";
import { DataTable } from "../src";
import { bulkActions } from "../src/bulk-actions";
import { rowActions } from "../src/row-actions";
import { selection } from "../src/selection";

for (const test of rowMenuTests({
  DataTable,
  rowActions,
  selection,
  bulkActions,
  danger: '[data-color="red"], [data-color="danger"], [data-color="error"]',
}))
  it(test.name, test.run);

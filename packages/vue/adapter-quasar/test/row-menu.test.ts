import { Quasar } from "quasar";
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
  menuIsList: true,
  danger: ".text-negative",
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

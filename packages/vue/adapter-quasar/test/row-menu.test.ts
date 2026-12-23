import { Quasar } from "quasar";
import { it } from "vitest";

import { rowMenuTests } from "../../vue/test/kit/rowMenu";
import { DataTable } from "../src";
import { rowActions } from "../src/row-actions";

for (const test of rowMenuTests({
  DataTable,
  rowActions,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

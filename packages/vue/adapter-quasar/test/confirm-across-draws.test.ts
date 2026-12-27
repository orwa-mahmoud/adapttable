import { Quasar } from "quasar";
import { it } from "vitest";

import { confirmAcrossDrawsTests } from "../../vue/test/kit/confirmAcrossDraws";
import { DataTable } from "../src";
import { rowActions } from "../src/row-actions";

for (const test of confirmAcrossDrawsTests({
  DataTable,
  rowActions,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

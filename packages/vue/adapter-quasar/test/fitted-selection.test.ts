import { Quasar } from "quasar";
import { it } from "vitest";

import { fittedSelectionTests } from "../../vue/test/kit/fittedSelection";
import { DataTable } from "../src";
import { fitColumns } from "../src/fit-columns";
import { selection } from "../src/selection";

for (const test of fittedSelectionTests({
  DataTable,
  fitColumns,
  selection,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

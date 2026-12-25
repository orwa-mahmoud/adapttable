import { Quasar } from "quasar";
import { it } from "vitest";

import { refusedSelectionTests } from "../../vue/test/kit/refusedSelection";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { grouping } from "../src/grouping";

for (const test of refusedSelectionTests({
  cards,
  DataTable,
  grouping,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

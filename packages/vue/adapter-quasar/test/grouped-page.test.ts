import { Quasar } from "quasar";
import { it } from "vitest";

import { groupedPageTests } from "../../vue/test/kit/groupedPage";
import { DataTable } from "../src";
import { grouping } from "../src/grouping";
import { selection } from "../src/selection";

for (const test of groupedPageTests({
  DataTable,
  grouping,
  selection,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

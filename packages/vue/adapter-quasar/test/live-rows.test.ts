import { Quasar } from "quasar";
import { it } from "vitest";

import { liveRowsTests } from "../../vue/test/kit/liveRows";
import { DataTable } from "../src";
import { editing } from "../src/editing";
import { selection } from "../src/selection";

for (const test of liveRowsTests({
  DataTable,
  editing,
  selection,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

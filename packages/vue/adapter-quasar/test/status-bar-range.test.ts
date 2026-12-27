import { Quasar } from "quasar";
import { it } from "vitest";

import { statusBarRangeTests } from "../../vue/test/kit/statusBarRange";
import { DataTable } from "../src";
import { statusBar } from "../src/status-bar";

for (const test of statusBarRangeTests({
  name: "quasar",
  DataTable,
  statusBar,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

import { it } from "vitest";

import { statusBarRangeTests } from "../../vue/test/kit/statusBarRange";
import { DataTable } from "../src";
import { statusBar } from "../src/status-bar";

for (const test of statusBarRangeTests({
  name: "vue-unstyled",
  DataTable,
  statusBar,
}))
  it(test.name, test.run);

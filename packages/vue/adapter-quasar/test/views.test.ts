import { Quasar } from "quasar";
import { it } from "vitest";

import { viewsTests } from "../../vue/test/kit/views";
import { DataTable } from "../src";

for (const test of viewsTests({
  name: "quasar",
  DataTable,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

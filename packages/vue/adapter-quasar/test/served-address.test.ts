import { Quasar } from "quasar";
import { it } from "vitest";

import { servedAddressTests } from "../../vue/test/kit/servedAddress";
import { DataTable } from "../src";

for (const test of servedAddressTests({
  DataTable,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

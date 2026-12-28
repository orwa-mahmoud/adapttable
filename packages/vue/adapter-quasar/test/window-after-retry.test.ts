import { Quasar } from "quasar";
import { it } from "vitest";

import { windowAfterRetryTests } from "../../vue/test/kit/windowAfterRetry";
import { DataTable } from "../src";
import { virtualize } from "../src/virtualize";

for (const test of windowAfterRetryTests({
  DataTable,
  virtualize,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

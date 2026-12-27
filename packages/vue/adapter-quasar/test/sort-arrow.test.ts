import { Quasar } from "quasar";
import { it } from "vitest";

import { sortArrowTests } from "../../vue/test/kit/sortArrow";
import { DataTable } from "../src";

for (const test of sortArrowTests({
  DataTable,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

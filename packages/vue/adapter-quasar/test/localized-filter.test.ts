import { Quasar } from "quasar";
import { it } from "vitest";

import { localizedFilterTests } from "../../vue/test/kit/localizedFilter";
import { DataTable } from "../src";
import { filters } from "../src/filters";

for (const test of localizedFilterTests({
  name: "quasar",
  DataTable,
  filters,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

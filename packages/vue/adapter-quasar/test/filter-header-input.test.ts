import { Quasar } from "quasar";
import { it } from "vitest";

import { filterHeaderInputTests } from "../../vue/test/kit/filterHeaderInput";
import { FilterHeaderRow } from "../src/header-filters";

for (const test of filterHeaderInputTests({
  name: "quasar",
  FilterHeaderRow,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

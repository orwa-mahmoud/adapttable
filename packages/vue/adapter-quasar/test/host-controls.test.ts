import { Quasar } from "quasar";
import { it } from "vitest";

import { hostControlTests } from "../../vue/test/kit/hostControls";
import { DataTable } from "../src";
import { filters } from "../src/filters";
import { savedViews } from "../src/saved-views";

for (const test of hostControlTests({
  DataTable,
  filters,
  savedViews,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

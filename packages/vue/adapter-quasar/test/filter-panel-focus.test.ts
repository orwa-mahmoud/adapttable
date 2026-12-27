import { Quasar } from "quasar";
import { it } from "vitest";

import { filterPanelFocusTests } from "../../vue/test/kit/filterPanelFocus";
import { DataTable } from "../src";
import { filters } from "../src/filters";
import { headerFilters } from "../src/header-filters";

for (const test of filterPanelFocusTests({
  DataTable,
  filters,
  headerFilters,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

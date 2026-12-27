import { Quasar } from "quasar";
import { it } from "vitest";

import { panelsPutAwayTests } from "../../vue/test/kit/panelsPutAway";
import { DataTable } from "../src";
import { filters } from "../src/filters";
import { headerFilters } from "../src/header-filters";

for (const test of panelsPutAwayTests({
  DataTable,
  filters,
  headerFilters,
  install: (app) => app.use(Quasar),
}))
  it(test.name, test.run);

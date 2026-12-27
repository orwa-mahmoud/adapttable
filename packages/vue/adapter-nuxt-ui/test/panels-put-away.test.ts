import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { panelsPutAwayTests } from "../../vue/test/kit/panelsPutAway";
import { DataTable } from "../src";
import { filters } from "../src/filters";
import { headerFilters } from "../src/header-filters";

for (const test of panelsPutAwayTests({
  DataTable,
  filters,
  headerFilters,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

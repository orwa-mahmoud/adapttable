import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { filterPanelFocusTests } from "../../vue/test/kit/filterPanelFocus";
import { DataTable } from "../src";
import { filters } from "../src/filters";
import { headerFilters } from "../src/header-filters";

for (const test of filterPanelFocusTests({
  DataTable,
  filters,
  headerFilters,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

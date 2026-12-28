import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { filterPanelFocusTests } from "../../vue/test/kit/filterPanelFocus";
import { DataTable } from "../src";
import { commandPalette } from "../src/command-palette";
import { filters } from "../src/filters";
import { findInTable } from "../src/find-in-table";
import { headerFilters } from "../src/header-filters";

for (const test of filterPanelFocusTests({
  DataTable,
  commandPalette,
  filters,
  findInTable,
  headerFilters,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

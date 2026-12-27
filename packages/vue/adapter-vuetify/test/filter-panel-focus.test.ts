import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { filterPanelFocusTests } from "../../vue/test/kit/filterPanelFocus";
import { commandPalette } from "../src/command-palette";
import DataTable from "../src/DataTable.vue";
import { filters } from "../src/filters";
import { findInTable } from "../src/find-in-table";
import { headerFilters } from "../src/header-filters";

for (const test of filterPanelFocusTests({
  DataTable,
  commandPalette,
  filters,
  findInTable,
  headerFilters,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

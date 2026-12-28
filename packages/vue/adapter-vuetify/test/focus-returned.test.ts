import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { focusReturnedTests } from "../../vue/test/kit/focusReturned";
import { collapsibleColumnGroups } from "../src/column-groups";
import { columnMenu } from "../src/column-menu";
import DataTable from "../src/DataTable.vue";
import { exportCsv } from "../src/export";
import { filters } from "../src/filters";
import { print } from "../src/print";
import { SavedViewsPanel } from "../src/saved-views";

for (const test of focusReturnedTests({
  DataTable,
  SavedViewsPanel,
  collapsibleColumnGroups,
  columnMenu,
  exportCsv,
  filters,
  print,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

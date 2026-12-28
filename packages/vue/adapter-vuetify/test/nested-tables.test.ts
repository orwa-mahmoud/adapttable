import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { nestedTablesTests } from "../../vue/test/kit/nestedTables";
import DataTable from "../src/DataTable.vue";
import { findInTable } from "../src/find-in-table";
import { nestedTable } from "../src/nested-table";
import { rowActions } from "../src/row-actions";

for (const test of nestedTablesTests({
  DataTable,
  findInTable,
  nestedTable,
  rowActions,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

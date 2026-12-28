import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { nestedTablesTests } from "../../vue/test/kit/nestedTables";
import { DataTable } from "../src";
import { findInTable } from "../src/find-in-table";
import { nestedTable } from "../src/nested-table";
import { rowActions } from "../src/row-actions";

for (const test of nestedTablesTests({
  DataTable,
  findInTable,
  nestedTable,
  rowActions,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

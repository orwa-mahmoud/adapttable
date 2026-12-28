import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { focusReturnedTests } from "../../vue/test/kit/focusReturned";
import { DataTable } from "../src";
import { collapsibleColumnGroups } from "../src/column-groups";
import { columnMenu } from "../src/column-menu";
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
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

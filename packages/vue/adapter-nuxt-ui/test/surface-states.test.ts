import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { surfaceStateTests } from "../../vue/test/kit/surfaceStates";
import { DataTable } from "../src";
import { bulkActions } from "../src/bulk-actions";
import { filters } from "../src/filters";
import { rowActions } from "../src/row-actions";
import { selection } from "../src/selection";

for (const test of surfaceStateTests({
  DataTable,
  bulkActions,
  filters,
  rowActions,
  selection,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

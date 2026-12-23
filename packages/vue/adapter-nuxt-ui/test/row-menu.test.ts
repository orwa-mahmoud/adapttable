import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { rowMenuTests } from "../../vue/test/kit/rowMenu";
import { DataTable } from "../src";
import { rowActions } from "../src/row-actions";

for (const test of rowMenuTests({
  DataTable,
  rowActions,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

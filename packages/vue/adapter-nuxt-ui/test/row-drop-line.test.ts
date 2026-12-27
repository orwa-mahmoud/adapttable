import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { rowDropLineTests } from "../../vue/test/kit/rowDropLine";
import { DataTable } from "../src";
import { rowActions } from "../src/row-actions";
import { rowDetail } from "../src/row-detail";
import { rowReorder } from "../src/row-reorder";
import { selection } from "../src/selection";

for (const test of rowDropLineTests({
  DataTable,
  rowReorder,
  selection,
  rowDetail,
  rowActions,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

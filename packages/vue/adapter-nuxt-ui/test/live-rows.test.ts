import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { liveRowsTests } from "../../vue/test/kit/liveRows";
import { DataTable } from "../src";
import { editing } from "../src/editing";
import { grouping } from "../src/grouping";
import { rowActions } from "../src/row-actions";
import { rowDetail } from "../src/row-detail";
import { selection } from "../src/selection";

for (const test of liveRowsTests({
  DataTable,
  editing,
  grouping,
  rowActions,
  rowDetail,
  selection,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

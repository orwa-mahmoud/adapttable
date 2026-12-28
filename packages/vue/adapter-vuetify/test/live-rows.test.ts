import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { liveRowsTests } from "../../vue/test/kit/liveRows";
import DataTable from "../src/DataTable.vue";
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
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

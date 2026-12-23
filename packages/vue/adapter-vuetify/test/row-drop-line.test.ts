import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { rowDropLineTests } from "../../vue/test/kit/rowDropLine";
import DataTable from "../src/DataTable.vue";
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
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

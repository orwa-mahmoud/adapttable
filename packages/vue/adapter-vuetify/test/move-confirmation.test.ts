import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { moveConfirmationTests } from "../../vue/test/kit/moveConfirmation";
import DataTable from "../src/DataTable.vue";
import { groupingPanel } from "../src/grouping-panel";
import { rowReorder } from "../src/row-reorder";

for (const test of moveConfirmationTests({
  DataTable,
  rowReorder,
  groupingPanel,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

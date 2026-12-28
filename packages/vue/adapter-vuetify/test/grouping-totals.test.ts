import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { groupingTotalsTests } from "../../vue/test/kit/groupingTotals";
import DataTable from "../src/DataTable.vue";
import { groupingPanel } from "../src/grouping-panel";

for (const test of groupingTotalsTests({
  DataTable,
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

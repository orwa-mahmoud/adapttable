import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { refusedSelectionTests } from "../../vue/test/kit/refusedSelection";
import DataTable from "../src/DataTable.vue";
import { grouping } from "../src/grouping";

for (const test of refusedSelectionTests({
  DataTable,
  grouping,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

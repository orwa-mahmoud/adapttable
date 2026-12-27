import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { groupedPageTests } from "../../vue/test/kit/groupedPage";
import DataTable from "../src/DataTable.vue";
import { grouping } from "../src/grouping";
import { selection } from "../src/selection";

for (const test of groupedPageTests({
  DataTable,
  grouping,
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

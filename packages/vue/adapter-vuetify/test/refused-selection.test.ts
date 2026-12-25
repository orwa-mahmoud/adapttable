import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { refusedSelectionTests } from "../../vue/test/kit/refusedSelection";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { grouping } from "../src/grouping";
import { selection } from "../src/selection";

for (const test of refusedSelectionTests({
  selection,
  cards,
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

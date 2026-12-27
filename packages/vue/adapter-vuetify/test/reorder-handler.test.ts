import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { reorderHandlerTests } from "../../vue/test/kit/reorderHandler";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { rowReorder } from "../src/row-reorder";

for (const test of reorderHandlerTests({
  DataTable,
  cards,
  rowReorder,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { surfaceMarkTests } from "../../vue/test/kit/surfaceMarks";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { rowActions } from "../src/row-actions";
import { selection } from "../src/selection";

for (const test of surfaceMarkTests({
  cards,
  DataTable,
  selection,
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

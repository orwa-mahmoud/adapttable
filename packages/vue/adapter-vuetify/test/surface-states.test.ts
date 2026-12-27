import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { surfaceStateTests } from "../../vue/test/kit/surfaceStates";
import { bulkActions } from "../src/bulk-actions";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { filters } from "../src/filters";
import { rowActions } from "../src/row-actions";
import { selection } from "../src/selection";

for (const test of surfaceStateTests({
  cards,
  DataTable,
  bulkActions,
  filters,
  rowActions,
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

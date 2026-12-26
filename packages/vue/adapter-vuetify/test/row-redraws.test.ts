import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { rowRedrawTests } from "../../vue/test/kit/rowRedraws";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { rowDetail } from "../src/row-detail";

for (const test of rowRedrawTests({
  cards,
  DataTable,
  rowDetail,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

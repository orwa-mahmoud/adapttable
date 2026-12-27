import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { confirmAcrossDrawsTests } from "../../vue/test/kit/confirmAcrossDraws";
import DataTable from "../src/DataTable.vue";
import { rowActions } from "../src/row-actions";

for (const test of confirmAcrossDrawsTests({
  DataTable,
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

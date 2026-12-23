import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { rowRedrawTests } from "../../vue/test/kit/rowRedraws";
import DataTable from "../src/DataTable.vue";

for (const test of rowRedrawTests({
  DataTable,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

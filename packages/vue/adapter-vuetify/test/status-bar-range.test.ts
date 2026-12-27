import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { statusBarRangeTests } from "../../vue/test/kit/statusBarRange";
import DataTable from "../src/DataTable.vue";
import { statusBar } from "../src/status-bar";

for (const test of statusBarRangeTests({
  name: "vuetify",
  DataTable,
  statusBar,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { windowAfterRetryTests } from "../../vue/test/kit/windowAfterRetry";
import DataTable from "../src/DataTable.vue";
import { virtualize } from "../src/virtualize";

for (const test of windowAfterRetryTests({
  DataTable,
  virtualize,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { localizedFilterTests } from "../../vue/test/kit/localizedFilter";
import DataTable from "../src/DataTable.vue";
import { filters } from "../src/filters";

for (const test of localizedFilterTests({
  name: "vuetify",
  DataTable,
  filters,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

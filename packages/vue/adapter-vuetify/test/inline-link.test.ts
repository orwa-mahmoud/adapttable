import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { inlineLinkTests } from "../../vue/test/kit/inlineLink";
import DataTable from "../src/DataTable.vue";
import { filters } from "../src/filters";

for (const test of inlineLinkTests({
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

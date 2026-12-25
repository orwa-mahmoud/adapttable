import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { viewsTests } from "../../vue/test/kit/views";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";

for (const test of viewsTests({
  cards,
  name: "vuetify",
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

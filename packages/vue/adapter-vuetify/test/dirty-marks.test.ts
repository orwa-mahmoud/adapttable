import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { dirtyMarksTests } from "../../vue/test/kit/dirtyMarks";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { dirtyIndicators, editing } from "../src/editing";

for (const test of dirtyMarksTests({
  cards,
  name: "vuetify",
  DataTable,
  dirtyIndicators,
  editing,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

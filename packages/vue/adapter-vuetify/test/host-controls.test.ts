import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { hostControlTests } from "../../vue/test/kit/hostControls";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { filters } from "../src/filters";
import { savedViews } from "../src/saved-views";
import { search } from "../src/search";

for (const test of hostControlTests({
  search,
  cards,
  DataTable,
  filters,
  savedViews,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

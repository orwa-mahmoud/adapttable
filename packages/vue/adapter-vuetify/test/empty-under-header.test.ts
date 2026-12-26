import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { emptyUnderHeaderTests } from "../../vue/test/kit/emptyUnderHeader";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { filters } from "../src/filters";
import { headerFilters } from "../src/header-filters";
import { search } from "../src/search";

for (const test of emptyUnderHeaderTests({
  search,
  cards,
  DataTable,
  filters,
  headerFilters,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

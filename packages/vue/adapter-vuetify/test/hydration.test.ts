import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { hydrationTests } from "../../vue/test/kit/hydration";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { filters } from "../src/filters";
import { grouping } from "../src/grouping";
import { headerFilters } from "../src/header-filters";
import { rowDetail } from "../src/row-detail";
import { selection } from "../src/selection";

for (const test of hydrationTests({
  cards,
  DataTable,
  filters,
  grouping,
  headerFilters,
  rowDetail,
  selection,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { groupedBodyTests } from "../../vue/test/kit/groupedBody";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { grouping } from "../src/grouping";
import { pinnedSummaryRows } from "../src/pinned-summary-rows";
import { selection } from "../src/selection";

for (const test of groupedBodyTests({
  cards,
  DataTable,
  grouping,
  pinnedSummaryRows,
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

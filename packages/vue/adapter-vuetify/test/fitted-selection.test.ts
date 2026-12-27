import { fitColumns } from "../src/fit-columns";
import { selection } from "../src/selection";
import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { fittedSelectionTests } from "../../vue/test/kit/fittedSelection";
import DataTable from "../src/DataTable.vue";

for (const test of fittedSelectionTests({
  DataTable,
  fitColumns,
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

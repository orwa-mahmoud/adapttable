import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { editConflictTests } from "../../vue/test/kit/editConflict";
import DataTable from "../src/DataTable.vue";
import { editing, rowEditing } from "../src/editing";

for (const test of editConflictTests({
  DataTable,
  editing,
  rowEditing,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

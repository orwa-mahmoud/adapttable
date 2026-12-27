import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { selectEditorTests } from "../../vue/test/kit/selectEditor";
import DataTable from "../src/DataTable.vue";
import { batchEditing, editing } from "../src/editing";

for (const test of selectEditorTests({
  DataTable,
  batchEditing,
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

import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { columnLayoutFeatureTests } from "../../vue/test/kit/columnLayoutFeature";
import { columnLayout } from "../src/column-layout";
import DataTable from "../src/DataTable.vue";

for (const test of columnLayoutFeatureTests({
  DataTable,
  columnLayout,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { linkStandardTests } from "../../vue/test/kit/linkStandard";
import DataTable from "../src/DataTable.vue";
import { standardFeatures } from "../src/preset";

for (const test of linkStandardTests({
  DataTable,
  standardFeatures,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

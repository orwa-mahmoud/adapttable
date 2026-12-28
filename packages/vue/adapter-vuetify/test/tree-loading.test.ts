import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { treeLoadingTests } from "../../vue/test/kit/treeLoading";
import DataTable from "../src/DataTable.vue";
import { tree } from "../src/tree";

for (const test of treeLoadingTests({
  DataTable,
  tree,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

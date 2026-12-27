import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { featureAddedLaterTests } from "../../vue/test/kit/featureAddedLater";
import DataTable from "../src/DataTable.vue";
import { sidePanel } from "../src/side-panel";
import { tree } from "../src/tree";

for (const test of featureAddedLaterTests({
  DataTable,
  sidePanel,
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

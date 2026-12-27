import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { sidePanelTabsTests } from "../../vue/test/kit/sidePanelTabs";
import DataTable from "../src/DataTable.vue";
import { sidePanel } from "../src/side-panel";

for (const test of sidePanelTabsTests({
  DataTable,
  sidePanel,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

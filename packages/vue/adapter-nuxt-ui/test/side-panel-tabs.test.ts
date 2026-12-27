import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { sidePanelTabsTests } from "../../vue/test/kit/sidePanelTabs";
import { DataTable } from "../src";
import { sidePanel } from "../src/side-panel";

for (const test of sidePanelTabsTests({
  DataTable,
  sidePanel,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

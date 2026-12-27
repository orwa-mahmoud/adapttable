import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { statusBarRangeTests } from "../../vue/test/kit/statusBarRange";
import { DataTable } from "../src";
import { statusBar } from "../src/status-bar";

for (const test of statusBarRangeTests({
  name: "nuxt-ui",
  DataTable,
  statusBar,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

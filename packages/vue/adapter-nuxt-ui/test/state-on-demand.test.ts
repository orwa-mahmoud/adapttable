import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { stateOnDemandTests } from "../../vue/test/kit/stateOnDemand";
import { DataTable } from "../src";

for (const test of stateOnDemandTests({
  DataTable,
  alert: '[data-slot="root"]',
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

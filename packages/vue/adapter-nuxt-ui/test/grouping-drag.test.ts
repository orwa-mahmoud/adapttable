import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { groupingDragTests } from "../../vue/test/kit/groupingDrag";
import { DataTable } from "../src";
import { groupingPanel } from "../src/grouping-panel";

for (const test of groupingDragTests({
  DataTable,
  groupingPanel,
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

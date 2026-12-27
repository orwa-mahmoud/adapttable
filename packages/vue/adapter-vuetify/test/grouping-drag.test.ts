import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { groupingDragTests } from "../../vue/test/kit/groupingDrag";
import { DataTable } from "../src";
import { groupingPanel } from "../src/grouping-panel";

for (const test of groupingDragTests({
  DataTable,
  groupingPanel,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

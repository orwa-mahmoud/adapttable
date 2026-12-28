import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { serverGroupsTests } from "../../vue/test/kit/serverGroups";
import DataTable from "../src/DataTable.vue";
import { editing } from "../src/editing";
import { grouping } from "../src/grouping";
import { selection } from "../src/selection";

for (const test of serverGroupsTests({
  DataTable,
  editing,
  grouping,
  selection,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { gridGestureTests } from "../../vue/test/kit/gridGestures";
import { cellNavigation } from "../src/cell-navigation";
import DataTable from "../src/DataTable.vue";
import { editing } from "../src/editing";

for (const test of gridGestureTests({
  DataTable,
  cellNavigation,
  editing,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

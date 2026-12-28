import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { treeSelectionTests } from "../../vue/test/kit/treeSelection";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import { selection } from "../src/selection";
import { tree } from "../src/tree";

for (const test of treeSelectionTests({
  DataTable,
  cards,
  selection,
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

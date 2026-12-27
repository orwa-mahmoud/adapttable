import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { windowedColumnsTests } from "../../vue/test/kit/windowedColumns";
import { DataTable } from "../src";
import { extraRows } from "../src/extra-rows";
import { grouping } from "../src/grouping";
import { rowActions } from "../src/row-actions";
import { rowDetail } from "../src/row-detail";
import { selection } from "../src/selection";
import { virtualize } from "../src/virtualize";

for (const test of windowedColumnsTests({
  DataTable,
  extraRows,
  grouping,
  rowActions,
  rowDetail,
  selection,
  virtualize,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

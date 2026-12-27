import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { focusKeptTests } from "../../vue/test/kit/focusKept";
import { bulkActions } from "../src/bulk-actions";
import { cards } from "../src/cards";
import DataTable from "../src/DataTable.vue";
import {
  batchEditing,
  editHistory,
  editing,
  undoRedoButtons,
} from "../src/editing";
import { rowActions } from "../src/row-actions";
import { rowReorder } from "../src/row-reorder";
import { search } from "../src/search";
import { selection } from "../src/selection";

for (const test of focusKeptTests({
  DataTable,
  batchEditing,
  bulkActions,
  cards,
  editHistory,
  editing,
  rowActions,
  rowReorder,
  search,
  selection,
  undoRedoButtons,
  install: (app) =>
    app.use(
      createVuetify({
        ssr: true,
        icons: { defaultSet: "mdi", aliases, sets: { mdi } },
      })
    ),
}))
  it(test.name, test.run);

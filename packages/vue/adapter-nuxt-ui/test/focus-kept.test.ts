import ui from "@nuxt/ui/vue-plugin";
import { it } from "vitest";

import { focusKeptTests } from "../../vue/test/kit/focusKept";
import { DataTable } from "../src";
import { bulkActions } from "../src/bulk-actions";
import { cards } from "../src/cards";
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
  install: (app) => {
    app.use(ui);
  },
}))
  it(test.name, test.run);

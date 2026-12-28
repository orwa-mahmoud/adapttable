import { it } from "vitest";
import { createVuetify } from "vuetify";
import { aliases, mdi } from "vuetify/iconsets/mdi-svg";

import { hydrationTests } from "../../vue/test/kit/hydration";
import { cards } from "../src/cards";
import { cellNavigation } from "../src/cell-navigation";
import { columnSelectionCheckbox } from "../src/column-selection";
import DataTable from "../src/DataTable.vue";
import { editHistory, editing, undoRedoButtons } from "../src/editing";
import { filters } from "../src/filters";
import { findInTable } from "../src/find-in-table";
import { grouping } from "../src/grouping";
import { groupingPanel } from "../src/grouping-panel";
import { headerFilters } from "../src/header-filters";
import { resizableColumns } from "../src/resizable-columns";
import { rowActions } from "../src/row-actions";
import { rowDetail } from "../src/row-detail";
import { rowPinning } from "../src/row-pinning";
import { selection } from "../src/selection";
import { sidePanel } from "../src/side-panel";

for (const test of hydrationTests({
  cellNavigation,
  columnSelectionCheckbox,
  resizableColumns,
  editHistory,
  editing,
  undoRedoButtons,
  findInTable,
  rowActions,
  rowPinning,
  sidePanel,
  cards,
  DataTable,
  filters,
  grouping,
  groupingPanel,
  headerFilters,
  rowDetail,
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

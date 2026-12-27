import { ID_INJECTION_KEY, ZINDEX_INJECTION_KEY } from "element-plus";
import { it } from "vitest";

import { hydrationTests } from "../../vue/test/kit/hydration";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { cellNavigation } from "../src/cell-navigation";
import { columnSelectionCheckbox } from "../src/column-selection";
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
  DataTable,
  cards,
  editHistory,
  editing,
  undoRedoButtons,
  filters,
  findInTable,
  grouping,
  groupingPanel,
  headerFilters,
  rowActions,
  rowDetail,
  rowPinning,
  selection,
  sidePanel,
  install: (app) => {
    app.provide(ID_INJECTION_KEY, { prefix: 7000, current: 0 });
    app.provide(ZINDEX_INJECTION_KEY, { current: 0 });
  },
}))
  it(test.name, test.run);

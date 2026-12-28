// @vitest-environment node
import { setup } from "@css-render/vue3-ssr";
import { it } from "vitest";

import { serverMenusTests } from "../../vue/test/kit/serverMenus";
import { DataTable } from "../src";
import { cards } from "../src/cards";
import { columnMenu } from "../src/column-menu";
import { commandPalette } from "../src/command-palette";
import { contextMenu } from "../src/context-menu";
import { filters } from "../src/filters";
import { groupingPanel } from "../src/grouping-panel";
import { headerFilters } from "../src/header-filters";
import { rowActions } from "../src/row-actions";
import { rowReorder } from "../src/row-reorder";
import { savedViews } from "../src/saved-views";

for (const test of serverMenusTests({
  DataTable,
  cards,
  columnMenu,
  commandPalette,
  contextMenu,
  filters,
  groupingPanel,
  headerFilters,
  rowActions,
  rowReorder,
  savedViews,
  install: (app) => {
    setup(app);
  },
}))
  it(test.name, test.run);

/**
 * The feature entries of the kit under test, by their shipped names.
 *
 * `kit-under-test/<entry>` is the folder of the kit whose tests run: each kit
 * maps the name to itself in its TypeScript and Vitest configs, and the
 * binding maps it to the reference kit.
 */
import * as batchEditingEntry from "kit-under-test/batch-editing";
import * as bulkActionsEntry from "kit-under-test/bulk-actions";
import * as cardsEntry from "kit-under-test/cards";
import * as cellNavigationEntry from "kit-under-test/cell-navigation";
import * as cellSpanEntry from "kit-under-test/cell-span";
import * as columnGroupsEntry from "kit-under-test/column-groups";
import * as columnLayoutEntry from "kit-under-test/column-layout";
import * as columnMenuEntry from "kit-under-test/column-menu";
import * as columnSelectionEntry from "kit-under-test/column-selection";
import * as commandPaletteEntry from "kit-under-test/command-palette";
import * as contextMenuEntry from "kit-under-test/context-menu";
import * as densityEntry from "kit-under-test/density";
import * as editingEntry from "kit-under-test/editing";
import * as exportEntry from "kit-under-test/export";
import * as extraRowsEntry from "kit-under-test/extra-rows";
import * as filteringEntry from "kit-under-test/filtering";
import * as filtersEntry from "kit-under-test/filters";
import * as findInTableEntry from "kit-under-test/find-in-table";
import * as fullscreenEntry from "kit-under-test/fullscreen";
import * as groupingEntry from "kit-under-test/grouping";
import * as groupingPanelEntry from "kit-under-test/grouping-panel";
import * as headerFiltersEntry from "kit-under-test/header-filters";
import * as multiSortEntry from "kit-under-test/multi-sort";
import * as nestedTableEntry from "kit-under-test/nested-table";
import * as pinnedSummaryRowsEntry from "kit-under-test/pinned-summary-rows";
import * as printEntry from "kit-under-test/print";
import * as resizableColumnsEntry from "kit-under-test/resizable-columns";
import * as rowActionsEntry from "kit-under-test/row-actions";
import * as rowAppearanceEntry from "kit-under-test/row-appearance";
import * as rowDetailEntry from "kit-under-test/row-detail";
import * as rowPinningEntry from "kit-under-test/row-pinning";
import * as rowReorderEntry from "kit-under-test/row-reorder";
import * as savedViewsEntry from "kit-under-test/saved-views";
import * as searchEntry from "kit-under-test/search";
import * as selectionEntry from "kit-under-test/selection";
import * as selectionStatsEntry from "kit-under-test/selection-stats";
import * as sidePanelEntry from "kit-under-test/side-panel";
import * as statusBarEntry from "kit-under-test/status-bar";
import * as treeEntry from "kit-under-test/tree";
import * as urlStateEntry from "kit-under-test/url-state";
import * as virtualizeEntry from "kit-under-test/virtualize";

import type { AngularKitFeatures } from "./kit";

/** Every feature factory of the kit under test. */
export const kitFeatures: AngularKitFeatures = {
  ...batchEditingEntry,
  ...bulkActionsEntry,
  ...cardsEntry,
  ...cellNavigationEntry,
  ...cellSpanEntry,
  ...columnGroupsEntry,
  ...columnLayoutEntry,
  ...columnMenuEntry,
  ...columnSelectionEntry,
  ...commandPaletteEntry,
  ...contextMenuEntry,
  ...densityEntry,
  ...editingEntry,
  ...exportEntry,
  ...extraRowsEntry,
  ...filteringEntry,
  ...filtersEntry,
  ...findInTableEntry,
  ...fullscreenEntry,
  ...groupingEntry,
  ...groupingPanelEntry,
  ...headerFiltersEntry,
  ...multiSortEntry,
  ...nestedTableEntry,
  ...pinnedSummaryRowsEntry,
  ...printEntry,
  ...resizableColumnsEntry,
  ...rowActionsEntry,
  ...rowAppearanceEntry,
  ...rowDetailEntry,
  ...rowPinningEntry,
  ...rowReorderEntry,
  ...savedViewsEntry,
  ...searchEntry,
  ...selectionEntry,
  ...selectionStatsEntry,
  ...sidePanelEntry,
  ...statusBarEntry,
  ...treeEntry,
  ...urlStateEntry,
  ...virtualizeEntry,
};

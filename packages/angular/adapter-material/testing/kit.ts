import * as batchEditingEntry from "@adapttable/angular-material/batch-editing";
import * as bulkActionsEntry from "@adapttable/angular-material/bulk-actions";
import * as cellNavigationEntry from "@adapttable/angular-material/cell-navigation";
import * as cellSpanEntry from "@adapttable/angular-material/cell-span";
import * as columnGroupsEntry from "@adapttable/angular-material/column-groups";
import * as columnLayoutEntry from "@adapttable/angular-material/column-layout";
import * as columnMenuEntry from "@adapttable/angular-material/column-menu";
import * as columnSelectionEntry from "@adapttable/angular-material/column-selection";
import * as commandPaletteEntry from "@adapttable/angular-material/command-palette";
import * as contextMenuEntry from "@adapttable/angular-material/context-menu";
import * as densityEntry from "@adapttable/angular-material/density";
import * as editingEntry from "@adapttable/angular-material/editing";
import * as exportEntry from "@adapttable/angular-material/export";
import * as extraRowsEntry from "@adapttable/angular-material/extra-rows";
import * as filteringEntry from "@adapttable/angular-material/filtering";
import * as filtersEntry from "@adapttable/angular-material/filters";
import * as findInTableEntry from "@adapttable/angular-material/find-in-table";
import * as fullscreenEntry from "@adapttable/angular-material/fullscreen";
import * as groupingEntry from "@adapttable/angular-material/grouping";
import * as groupingPanelEntry from "@adapttable/angular-material/grouping-panel";
import * as headerFiltersEntry from "@adapttable/angular-material/header-filters";
import * as multiSortEntry from "@adapttable/angular-material/multi-sort";
import * as nestedTableEntry from "@adapttable/angular-material/nested-table";
import * as pinnedSummaryRowsEntry from "@adapttable/angular-material/pinned-summary-rows";
import * as printEntry from "@adapttable/angular-material/print";
import * as resizableColumnsEntry from "@adapttable/angular-material/resizable-columns";
import * as rowActionsEntry from "@adapttable/angular-material/row-actions";
import * as rowAppearanceEntry from "@adapttable/angular-material/row-appearance";
import * as rowDetailEntry from "@adapttable/angular-material/row-detail";
import * as rowPinningEntry from "@adapttable/angular-material/row-pinning";
import * as rowReorderEntry from "@adapttable/angular-material/row-reorder";
import * as savedViewsEntry from "@adapttable/angular-material/saved-views";
import * as selectionEntry from "@adapttable/angular-material/selection";
import * as selectionStatsEntry from "@adapttable/angular-material/selection-stats";
import * as sidePanelEntry from "@adapttable/angular-material/side-panel";
import * as statusBarEntry from "@adapttable/angular-material/status-bar";
import * as treeEntry from "@adapttable/angular-material/tree";
import * as virtualizeEntry from "@adapttable/angular-material/virtualize";

import type { AngularKitUnderTest } from "../../angular/test/kit/kit";
import { AdaptCommandPaletteButton } from "../command-palette/palette";
import { pivotTableModel } from "../pivot/pivotTableModel";
import { AdaptSidePanelFrame } from "../side-panel/panel";
import { AdaptAutoFilterForm } from "../src/components/autoFilterForm";
import {
  AdaptCheckboxCellEditor,
  AdaptEditableCell,
} from "../src/components/editableCell";
import { AdaptFilterPopover } from "../src/components/filterPopover";
import { AdaptGroupingPanel } from "../src/components/groupingPanel";
import { AdaptPaginationFooter } from "../src/components/paginationFooter";
import { AdaptPivotPanel } from "../src/components/pivotPanel";
import { AdaptSavedViewsPanel } from "../src/components/savedViewsPanel";
import { AdaptTableSkeleton } from "../src/components/tableSkeleton";
import {
  AdaptExportButton,
  AdaptPrintButton,
} from "../src/components/toolbarExtras";
import { AdaptDataTable } from "../src/dataTable";
import { AdaptStatusBarLive } from "../status-bar";
import { kitSelector } from "../testUtils";

/** The material kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "angular-material",
  Table: AdaptDataTable,
  features: {
    ...batchEditingEntry,
    ...bulkActionsEntry,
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
    ...selectionEntry,
    ...selectionStatsEntry,
    ...sidePanelEntry,
    ...statusBarEntry,
    ...treeEntry,
    ...virtualizeEntry,
  },
  components: {
    AdaptPaginationFooter,
    AdaptAutoFilterForm,
    AdaptCheckboxCellEditor,
    AdaptCommandPaletteButton,
    AdaptEditableCell,
    AdaptExportButton,
    AdaptFilterPopover,
    AdaptGroupingPanel,
    AdaptPivotPanel,
    AdaptPrintButton,
    AdaptSavedViewsPanel,
    AdaptSidePanelFrame,
    AdaptStatusBarLive,
    AdaptTableSkeleton,
    pivotTableModel,
  },
  kitSelector,
};

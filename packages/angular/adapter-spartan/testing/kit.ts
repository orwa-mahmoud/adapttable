import * as batchEditingEntry from "@adapttable/spartan/batch-editing";
import * as bulkActionsEntry from "@adapttable/spartan/bulk-actions";
import * as cellNavigationEntry from "@adapttable/spartan/cell-navigation";
import * as cellSpanEntry from "@adapttable/spartan/cell-span";
import * as columnGroupsEntry from "@adapttable/spartan/column-groups";
import * as columnLayoutEntry from "@adapttable/spartan/column-layout";
import * as columnMenuEntry from "@adapttable/spartan/column-menu";
import * as columnSelectionEntry from "@adapttable/spartan/column-selection";
import * as commandPaletteEntry from "@adapttable/spartan/command-palette";
import * as contextMenuEntry from "@adapttable/spartan/context-menu";
import * as densityEntry from "@adapttable/spartan/density";
import * as editingEntry from "@adapttable/spartan/editing";
import * as exportEntry from "@adapttable/spartan/export";
import * as extraRowsEntry from "@adapttable/spartan/extra-rows";
import * as filteringEntry from "@adapttable/spartan/filtering";
import * as filtersEntry from "@adapttable/spartan/filters";
import * as findInTableEntry from "@adapttable/spartan/find-in-table";
import * as fullscreenEntry from "@adapttable/spartan/fullscreen";
import * as groupingEntry from "@adapttable/spartan/grouping";
import * as groupingPanelEntry from "@adapttable/spartan/grouping-panel";
import * as headerFiltersEntry from "@adapttable/spartan/header-filters";
import * as multiSortEntry from "@adapttable/spartan/multi-sort";
import * as nestedTableEntry from "@adapttable/spartan/nested-table";
import * as pinnedSummaryRowsEntry from "@adapttable/spartan/pinned-summary-rows";
import * as printEntry from "@adapttable/spartan/print";
import * as resizableColumnsEntry from "@adapttable/spartan/resizable-columns";
import * as rowActionsEntry from "@adapttable/spartan/row-actions";
import * as rowAppearanceEntry from "@adapttable/spartan/row-appearance";
import * as rowDetailEntry from "@adapttable/spartan/row-detail";
import * as rowPinningEntry from "@adapttable/spartan/row-pinning";
import * as rowReorderEntry from "@adapttable/spartan/row-reorder";
import * as savedViewsEntry from "@adapttable/spartan/saved-views";
import * as selectionEntry from "@adapttable/spartan/selection";
import * as selectionStatsEntry from "@adapttable/spartan/selection-stats";
import * as sidePanelEntry from "@adapttable/spartan/side-panel";
import * as statusBarEntry from "@adapttable/spartan/status-bar";
import * as treeEntry from "@adapttable/spartan/tree";
import * as virtualizeEntry from "@adapttable/spartan/virtualize";

import {
  type AngularKitUnderTest,
  kitPartSelector,
} from "../../angular/test/kit/kit";
import { AdaptCommandPaletteButton } from "../command-palette/palette";
import { pivotTableModel } from "../pivot/pivotTableModel";
import { AdaptSidePanelFrame } from "../side-panel/panel";
import { AdaptAutoFilterForm } from "../src/components/autoFilterForm";
import {
  AdaptCheckboxCellEditor,
  AdaptEditableCell,
  AdaptNativeCellEditor,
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

/** The spartan kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "spartan",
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
    AdaptNativeCellEditor,
    AdaptPivotPanel,
    AdaptPrintButton,
    AdaptSavedViewsPanel,
    AdaptSidePanelFrame,
    AdaptStatusBarLive,
    AdaptTableSkeleton,
    pivotTableModel,
  },
  kitSelector: kitPartSelector("spartan"),
};

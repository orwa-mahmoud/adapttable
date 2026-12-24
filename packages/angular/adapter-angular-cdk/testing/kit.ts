import * as batchEditingEntry from "@adapttable/angular-cdk/batch-editing";
import * as bulkActionsEntry from "@adapttable/angular-cdk/bulk-actions";
import * as cellNavigationEntry from "@adapttable/angular-cdk/cell-navigation";
import * as cellSpanEntry from "@adapttable/angular-cdk/cell-span";
import * as columnGroupsEntry from "@adapttable/angular-cdk/column-groups";
import * as columnLayoutEntry from "@adapttable/angular-cdk/column-layout";
import * as columnMenuEntry from "@adapttable/angular-cdk/column-menu";
import * as columnSelectionEntry from "@adapttable/angular-cdk/column-selection";
import * as commandPaletteEntry from "@adapttable/angular-cdk/command-palette";
import * as contextMenuEntry from "@adapttable/angular-cdk/context-menu";
import * as densityEntry from "@adapttable/angular-cdk/density";
import * as editingEntry from "@adapttable/angular-cdk/editing";
import * as exportEntry from "@adapttable/angular-cdk/export";
import * as extraRowsEntry from "@adapttable/angular-cdk/extra-rows";
import * as filteringEntry from "@adapttable/angular-cdk/filtering";
import * as filtersEntry from "@adapttable/angular-cdk/filters";
import * as findInTableEntry from "@adapttable/angular-cdk/find-in-table";
import * as fullscreenEntry from "@adapttable/angular-cdk/fullscreen";
import * as groupingEntry from "@adapttable/angular-cdk/grouping";
import * as groupingPanelEntry from "@adapttable/angular-cdk/grouping-panel";
import * as headerFiltersEntry from "@adapttable/angular-cdk/header-filters";
import * as multiSortEntry from "@adapttable/angular-cdk/multi-sort";
import * as nestedTableEntry from "@adapttable/angular-cdk/nested-table";
import * as pinnedSummaryRowsEntry from "@adapttable/angular-cdk/pinned-summary-rows";
import * as printEntry from "@adapttable/angular-cdk/print";
import * as resizableColumnsEntry from "@adapttable/angular-cdk/resizable-columns";
import * as rowActionsEntry from "@adapttable/angular-cdk/row-actions";
import * as rowAppearanceEntry from "@adapttable/angular-cdk/row-appearance";
import * as rowDetailEntry from "@adapttable/angular-cdk/row-detail";
import * as rowPinningEntry from "@adapttable/angular-cdk/row-pinning";
import * as rowReorderEntry from "@adapttable/angular-cdk/row-reorder";
import * as savedViewsEntry from "@adapttable/angular-cdk/saved-views";
import * as selectionEntry from "@adapttable/angular-cdk/selection";
import * as selectionStatsEntry from "@adapttable/angular-cdk/selection-stats";
import * as sidePanelEntry from "@adapttable/angular-cdk/side-panel";
import * as statusBarEntry from "@adapttable/angular-cdk/status-bar";
import * as treeEntry from "@adapttable/angular-cdk/tree";
import * as virtualizeEntry from "@adapttable/angular-cdk/virtualize";

import {
  type AngularKitUnderTest,
  partSelector,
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

/** The angular-cdk kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "angular-cdk",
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
  kitSelector: partSelector,
};

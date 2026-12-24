import * as batchEditingEntry from "@adapttable/angular-unstyled/batch-editing";
import * as bulkActionsEntry from "@adapttable/angular-unstyled/bulk-actions";
import * as cellNavigationEntry from "@adapttable/angular-unstyled/cell-navigation";
import * as cellSpanEntry from "@adapttable/angular-unstyled/cell-span";
import * as columnGroupsEntry from "@adapttable/angular-unstyled/column-groups";
import * as columnLayoutEntry from "@adapttable/angular-unstyled/column-layout";
import * as columnMenuEntry from "@adapttable/angular-unstyled/column-menu";
import * as columnSelectionEntry from "@adapttable/angular-unstyled/column-selection";
import * as commandPaletteEntry from "@adapttable/angular-unstyled/command-palette";
import * as contextMenuEntry from "@adapttable/angular-unstyled/context-menu";
import * as densityEntry from "@adapttable/angular-unstyled/density";
import * as editingEntry from "@adapttable/angular-unstyled/editing";
import * as exportEntry from "@adapttable/angular-unstyled/export";
import * as extraRowsEntry from "@adapttable/angular-unstyled/extra-rows";
import * as filteringEntry from "@adapttable/angular-unstyled/filtering";
import * as filtersEntry from "@adapttable/angular-unstyled/filters";
import * as findInTableEntry from "@adapttable/angular-unstyled/find-in-table";
import * as fullscreenEntry from "@adapttable/angular-unstyled/fullscreen";
import * as groupingEntry from "@adapttable/angular-unstyled/grouping";
import * as groupingPanelEntry from "@adapttable/angular-unstyled/grouping-panel";
import * as headerFiltersEntry from "@adapttable/angular-unstyled/header-filters";
import * as multiSortEntry from "@adapttable/angular-unstyled/multi-sort";
import * as nestedTableEntry from "@adapttable/angular-unstyled/nested-table";
import * as pinnedSummaryRowsEntry from "@adapttable/angular-unstyled/pinned-summary-rows";
import * as printEntry from "@adapttable/angular-unstyled/print";
import * as resizableColumnsEntry from "@adapttable/angular-unstyled/resizable-columns";
import * as rowActionsEntry from "@adapttable/angular-unstyled/row-actions";
import * as rowAppearanceEntry from "@adapttable/angular-unstyled/row-appearance";
import * as rowDetailEntry from "@adapttable/angular-unstyled/row-detail";
import * as rowPinningEntry from "@adapttable/angular-unstyled/row-pinning";
import * as rowReorderEntry from "@adapttable/angular-unstyled/row-reorder";
import * as savedViewsEntry from "@adapttable/angular-unstyled/saved-views";
import * as selectionEntry from "@adapttable/angular-unstyled/selection";
import * as selectionStatsEntry from "@adapttable/angular-unstyled/selection-stats";
import * as sidePanelEntry from "@adapttable/angular-unstyled/side-panel";
import * as statusBarEntry from "@adapttable/angular-unstyled/status-bar";
import * as treeEntry from "@adapttable/angular-unstyled/tree";
import * as virtualizeEntry from "@adapttable/angular-unstyled/virtualize";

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

/** The angular-unstyled kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "angular-unstyled",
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

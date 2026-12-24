import * as batchEditingEntry from "@adapttable/angular-aria/batch-editing";
import * as bulkActionsEntry from "@adapttable/angular-aria/bulk-actions";
import * as cellNavigationEntry from "@adapttable/angular-aria/cell-navigation";
import * as cellSpanEntry from "@adapttable/angular-aria/cell-span";
import * as columnGroupsEntry from "@adapttable/angular-aria/column-groups";
import * as columnLayoutEntry from "@adapttable/angular-aria/column-layout";
import * as columnMenuEntry from "@adapttable/angular-aria/column-menu";
import * as columnSelectionEntry from "@adapttable/angular-aria/column-selection";
import * as commandPaletteEntry from "@adapttable/angular-aria/command-palette";
import * as contextMenuEntry from "@adapttable/angular-aria/context-menu";
import * as densityEntry from "@adapttable/angular-aria/density";
import * as editingEntry from "@adapttable/angular-aria/editing";
import * as exportEntry from "@adapttable/angular-aria/export";
import * as extraRowsEntry from "@adapttable/angular-aria/extra-rows";
import * as filteringEntry from "@adapttable/angular-aria/filtering";
import * as filtersEntry from "@adapttable/angular-aria/filters";
import * as findInTableEntry from "@adapttable/angular-aria/find-in-table";
import * as fullscreenEntry from "@adapttable/angular-aria/fullscreen";
import * as groupingEntry from "@adapttable/angular-aria/grouping";
import * as groupingPanelEntry from "@adapttable/angular-aria/grouping-panel";
import * as headerFiltersEntry from "@adapttable/angular-aria/header-filters";
import * as multiSortEntry from "@adapttable/angular-aria/multi-sort";
import * as nestedTableEntry from "@adapttable/angular-aria/nested-table";
import * as pinnedSummaryRowsEntry from "@adapttable/angular-aria/pinned-summary-rows";
import * as printEntry from "@adapttable/angular-aria/print";
import * as resizableColumnsEntry from "@adapttable/angular-aria/resizable-columns";
import * as rowActionsEntry from "@adapttable/angular-aria/row-actions";
import * as rowAppearanceEntry from "@adapttable/angular-aria/row-appearance";
import * as rowDetailEntry from "@adapttable/angular-aria/row-detail";
import * as rowPinningEntry from "@adapttable/angular-aria/row-pinning";
import * as rowReorderEntry from "@adapttable/angular-aria/row-reorder";
import * as savedViewsEntry from "@adapttable/angular-aria/saved-views";
import * as selectionEntry from "@adapttable/angular-aria/selection";
import * as selectionStatsEntry from "@adapttable/angular-aria/selection-stats";
import * as sidePanelEntry from "@adapttable/angular-aria/side-panel";
import * as statusBarEntry from "@adapttable/angular-aria/status-bar";
import * as treeEntry from "@adapttable/angular-aria/tree";
import * as virtualizeEntry from "@adapttable/angular-aria/virtualize";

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

/** The angular-aria kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "angular-aria",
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

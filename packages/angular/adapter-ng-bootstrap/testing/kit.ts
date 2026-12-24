import * as batchEditingEntry from "@adapttable/ng-bootstrap/batch-editing";
import * as bulkActionsEntry from "@adapttable/ng-bootstrap/bulk-actions";
import * as cellNavigationEntry from "@adapttable/ng-bootstrap/cell-navigation";
import * as cellSpanEntry from "@adapttable/ng-bootstrap/cell-span";
import * as columnGroupsEntry from "@adapttable/ng-bootstrap/column-groups";
import * as columnLayoutEntry from "@adapttable/ng-bootstrap/column-layout";
import * as columnMenuEntry from "@adapttable/ng-bootstrap/column-menu";
import * as columnSelectionEntry from "@adapttable/ng-bootstrap/column-selection";
import * as commandPaletteEntry from "@adapttable/ng-bootstrap/command-palette";
import * as contextMenuEntry from "@adapttable/ng-bootstrap/context-menu";
import * as densityEntry from "@adapttable/ng-bootstrap/density";
import * as editingEntry from "@adapttable/ng-bootstrap/editing";
import * as exportEntry from "@adapttable/ng-bootstrap/export";
import * as extraRowsEntry from "@adapttable/ng-bootstrap/extra-rows";
import * as filteringEntry from "@adapttable/ng-bootstrap/filtering";
import * as filtersEntry from "@adapttable/ng-bootstrap/filters";
import * as findInTableEntry from "@adapttable/ng-bootstrap/find-in-table";
import * as fullscreenEntry from "@adapttable/ng-bootstrap/fullscreen";
import * as groupingEntry from "@adapttable/ng-bootstrap/grouping";
import * as groupingPanelEntry from "@adapttable/ng-bootstrap/grouping-panel";
import * as headerFiltersEntry from "@adapttable/ng-bootstrap/header-filters";
import * as multiSortEntry from "@adapttable/ng-bootstrap/multi-sort";
import * as nestedTableEntry from "@adapttable/ng-bootstrap/nested-table";
import * as pinnedSummaryRowsEntry from "@adapttable/ng-bootstrap/pinned-summary-rows";
import * as printEntry from "@adapttable/ng-bootstrap/print";
import * as resizableColumnsEntry from "@adapttable/ng-bootstrap/resizable-columns";
import * as rowActionsEntry from "@adapttable/ng-bootstrap/row-actions";
import * as rowAppearanceEntry from "@adapttable/ng-bootstrap/row-appearance";
import * as rowDetailEntry from "@adapttable/ng-bootstrap/row-detail";
import * as rowPinningEntry from "@adapttable/ng-bootstrap/row-pinning";
import * as rowReorderEntry from "@adapttable/ng-bootstrap/row-reorder";
import * as savedViewsEntry from "@adapttable/ng-bootstrap/saved-views";
import * as selectionEntry from "@adapttable/ng-bootstrap/selection";
import * as selectionStatsEntry from "@adapttable/ng-bootstrap/selection-stats";
import * as sidePanelEntry from "@adapttable/ng-bootstrap/side-panel";
import * as statusBarEntry from "@adapttable/ng-bootstrap/status-bar";
import * as treeEntry from "@adapttable/ng-bootstrap/tree";
import * as virtualizeEntry from "@adapttable/ng-bootstrap/virtualize";

import type { AngularKitUnderTest } from "../../angular/test/kit/kit";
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
import { ngBootstrapPart } from "../testUtils";

/** The ng-bootstrap kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "ng-bootstrap",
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
  kitSelector: ngBootstrapPart,
};

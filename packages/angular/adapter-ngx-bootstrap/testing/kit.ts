// Generated from the ng-bootstrap kit's file by scripts/angular-bootstrap-shared.mjs. Edit that one.
import * as batchEditingEntry from "@adapttable/ngx-bootstrap/batch-editing";
import * as bulkActionsEntry from "@adapttable/ngx-bootstrap/bulk-actions";
import * as cellNavigationEntry from "@adapttable/ngx-bootstrap/cell-navigation";
import * as cellSpanEntry from "@adapttable/ngx-bootstrap/cell-span";
import * as columnGroupsEntry from "@adapttable/ngx-bootstrap/column-groups";
import * as columnLayoutEntry from "@adapttable/ngx-bootstrap/column-layout";
import * as columnMenuEntry from "@adapttable/ngx-bootstrap/column-menu";
import * as columnSelectionEntry from "@adapttable/ngx-bootstrap/column-selection";
import * as commandPaletteEntry from "@adapttable/ngx-bootstrap/command-palette";
import * as contextMenuEntry from "@adapttable/ngx-bootstrap/context-menu";
import * as densityEntry from "@adapttable/ngx-bootstrap/density";
import * as editingEntry from "@adapttable/ngx-bootstrap/editing";
import * as exportEntry from "@adapttable/ngx-bootstrap/export";
import * as extraRowsEntry from "@adapttable/ngx-bootstrap/extra-rows";
import * as filteringEntry from "@adapttable/ngx-bootstrap/filtering";
import * as filtersEntry from "@adapttable/ngx-bootstrap/filters";
import * as findInTableEntry from "@adapttable/ngx-bootstrap/find-in-table";
import * as fullscreenEntry from "@adapttable/ngx-bootstrap/fullscreen";
import * as groupingEntry from "@adapttable/ngx-bootstrap/grouping";
import * as groupingPanelEntry from "@adapttable/ngx-bootstrap/grouping-panel";
import * as headerFiltersEntry from "@adapttable/ngx-bootstrap/header-filters";
import * as multiSortEntry from "@adapttable/ngx-bootstrap/multi-sort";
import * as nestedTableEntry from "@adapttable/ngx-bootstrap/nested-table";
import * as pinnedSummaryRowsEntry from "@adapttable/ngx-bootstrap/pinned-summary-rows";
import * as printEntry from "@adapttable/ngx-bootstrap/print";
import * as resizableColumnsEntry from "@adapttable/ngx-bootstrap/resizable-columns";
import * as rowActionsEntry from "@adapttable/ngx-bootstrap/row-actions";
import * as rowAppearanceEntry from "@adapttable/ngx-bootstrap/row-appearance";
import * as rowDetailEntry from "@adapttable/ngx-bootstrap/row-detail";
import * as rowPinningEntry from "@adapttable/ngx-bootstrap/row-pinning";
import * as rowReorderEntry from "@adapttable/ngx-bootstrap/row-reorder";
import * as savedViewsEntry from "@adapttable/ngx-bootstrap/saved-views";
import * as selectionEntry from "@adapttable/ngx-bootstrap/selection";
import * as selectionStatsEntry from "@adapttable/ngx-bootstrap/selection-stats";
import * as sidePanelEntry from "@adapttable/ngx-bootstrap/side-panel";
import * as statusBarEntry from "@adapttable/ngx-bootstrap/status-bar";
import * as treeEntry from "@adapttable/ngx-bootstrap/tree";
import * as virtualizeEntry from "@adapttable/ngx-bootstrap/virtualize";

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
import { ngxBootstrapPart } from "../testUtils";

/** The ngx-bootstrap kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "ngx-bootstrap",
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
  kitSelector: ngxBootstrapPart,
};

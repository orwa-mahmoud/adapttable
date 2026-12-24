import * as batchEditingEntry from "@adapttable/taiga-ui/batch-editing";
import * as bulkActionsEntry from "@adapttable/taiga-ui/bulk-actions";
import * as cellNavigationEntry from "@adapttable/taiga-ui/cell-navigation";
import * as cellSpanEntry from "@adapttable/taiga-ui/cell-span";
import * as columnGroupsEntry from "@adapttable/taiga-ui/column-groups";
import * as columnLayoutEntry from "@adapttable/taiga-ui/column-layout";
import * as columnMenuEntry from "@adapttable/taiga-ui/column-menu";
import * as columnSelectionEntry from "@adapttable/taiga-ui/column-selection";
import * as commandPaletteEntry from "@adapttable/taiga-ui/command-palette";
import * as contextMenuEntry from "@adapttable/taiga-ui/context-menu";
import * as densityEntry from "@adapttable/taiga-ui/density";
import * as editingEntry from "@adapttable/taiga-ui/editing";
import * as exportEntry from "@adapttable/taiga-ui/export";
import * as extraRowsEntry from "@adapttable/taiga-ui/extra-rows";
import * as filteringEntry from "@adapttable/taiga-ui/filtering";
import * as filtersEntry from "@adapttable/taiga-ui/filters";
import * as findInTableEntry from "@adapttable/taiga-ui/find-in-table";
import * as fullscreenEntry from "@adapttable/taiga-ui/fullscreen";
import * as groupingEntry from "@adapttable/taiga-ui/grouping";
import * as groupingPanelEntry from "@adapttable/taiga-ui/grouping-panel";
import * as headerFiltersEntry from "@adapttable/taiga-ui/header-filters";
import * as multiSortEntry from "@adapttable/taiga-ui/multi-sort";
import * as nestedTableEntry from "@adapttable/taiga-ui/nested-table";
import * as pinnedSummaryRowsEntry from "@adapttable/taiga-ui/pinned-summary-rows";
import * as printEntry from "@adapttable/taiga-ui/print";
import * as resizableColumnsEntry from "@adapttable/taiga-ui/resizable-columns";
import * as rowActionsEntry from "@adapttable/taiga-ui/row-actions";
import * as rowAppearanceEntry from "@adapttable/taiga-ui/row-appearance";
import * as rowDetailEntry from "@adapttable/taiga-ui/row-detail";
import * as rowPinningEntry from "@adapttable/taiga-ui/row-pinning";
import * as rowReorderEntry from "@adapttable/taiga-ui/row-reorder";
import * as savedViewsEntry from "@adapttable/taiga-ui/saved-views";
import * as selectionEntry from "@adapttable/taiga-ui/selection";
import * as selectionStatsEntry from "@adapttable/taiga-ui/selection-stats";
import * as sidePanelEntry from "@adapttable/taiga-ui/side-panel";
import * as statusBarEntry from "@adapttable/taiga-ui/status-bar";
import * as treeEntry from "@adapttable/taiga-ui/tree";
import * as virtualizeEntry from "@adapttable/taiga-ui/virtualize";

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
import { chooseTaigaOption } from "../src/taigaTestHelpers";
import { AdaptStatusBarLive } from "../status-bar";

/** The taiga-ui kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "taiga-ui",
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
  kitSelector: kitPartSelector("taiga"),
  async chooseOption(fixture, control, value) {
    if (!(control instanceof HTMLElement) || !control.matches("[tuiSelect]"))
      return false;
    await chooseTaigaOption(fixture, control, value);
    return true;
  },
};

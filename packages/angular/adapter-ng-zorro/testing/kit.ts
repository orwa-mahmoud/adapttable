import * as batchEditingEntry from "@adapttable/ng-zorro/batch-editing";
import * as bulkActionsEntry from "@adapttable/ng-zorro/bulk-actions";
import * as cellNavigationEntry from "@adapttable/ng-zorro/cell-navigation";
import * as cellSpanEntry from "@adapttable/ng-zorro/cell-span";
import * as columnGroupsEntry from "@adapttable/ng-zorro/column-groups";
import * as columnLayoutEntry from "@adapttable/ng-zorro/column-layout";
import * as columnMenuEntry from "@adapttable/ng-zorro/column-menu";
import * as columnSelectionEntry from "@adapttable/ng-zorro/column-selection";
import * as commandPaletteEntry from "@adapttable/ng-zorro/command-palette";
import * as contextMenuEntry from "@adapttable/ng-zorro/context-menu";
import * as densityEntry from "@adapttable/ng-zorro/density";
import * as editingEntry from "@adapttable/ng-zorro/editing";
import * as exportEntry from "@adapttable/ng-zorro/export";
import * as extraRowsEntry from "@adapttable/ng-zorro/extra-rows";
import * as filteringEntry from "@adapttable/ng-zorro/filtering";
import * as filtersEntry from "@adapttable/ng-zorro/filters";
import * as findInTableEntry from "@adapttable/ng-zorro/find-in-table";
import * as fullscreenEntry from "@adapttable/ng-zorro/fullscreen";
import * as groupingEntry from "@adapttable/ng-zorro/grouping";
import * as groupingPanelEntry from "@adapttable/ng-zorro/grouping-panel";
import * as headerFiltersEntry from "@adapttable/ng-zorro/header-filters";
import * as multiSortEntry from "@adapttable/ng-zorro/multi-sort";
import * as nestedTableEntry from "@adapttable/ng-zorro/nested-table";
import * as pinnedSummaryRowsEntry from "@adapttable/ng-zorro/pinned-summary-rows";
import * as printEntry from "@adapttable/ng-zorro/print";
import * as resizableColumnsEntry from "@adapttable/ng-zorro/resizable-columns";
import * as rowActionsEntry from "@adapttable/ng-zorro/row-actions";
import * as rowAppearanceEntry from "@adapttable/ng-zorro/row-appearance";
import * as rowDetailEntry from "@adapttable/ng-zorro/row-detail";
import * as rowPinningEntry from "@adapttable/ng-zorro/row-pinning";
import * as rowReorderEntry from "@adapttable/ng-zorro/row-reorder";
import * as savedViewsEntry from "@adapttable/ng-zorro/saved-views";
import * as selectionEntry from "@adapttable/ng-zorro/selection";
import * as selectionStatsEntry from "@adapttable/ng-zorro/selection-stats";
import * as sidePanelEntry from "@adapttable/ng-zorro/side-panel";
import * as statusBarEntry from "@adapttable/ng-zorro/status-bar";
import * as treeEntry from "@adapttable/ng-zorro/tree";
import * as virtualizeEntry from "@adapttable/ng-zorro/virtualize";
import { getDebugNode } from "@angular/core";
import { NzSelectComponent } from "ng-zorro-antd/select";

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
import { kitSelector } from "../testUtils";

/** The ng-zorro kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "ng-zorro",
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
  kitSelector,
  async chooseOption(fixture, control, value) {
    if (!control.matches("nz-select")) return false;
    const select = getDebugNode(control)?.injector.get(NzSelectComponent);
    if (!select) throw new Error("NG-ZORRO select is not rendered");
    const choice = select.listOfContainerItem.find(
      (item) => item.nzValue === value
    );
    if (!choice) throw new Error(`No select option for ${value}`);
    control.querySelector<HTMLElement>("nz-select-top-control")!.click();
    await fixture.whenStable();
    const popup = select.cdkConnectedOverlay.overlayRef.overlayElement;
    const option = [
      ...popup.querySelectorAll<HTMLElement>("nz-option-item"),
    ].find((item) => item.getAttribute("title") === String(choice.nzLabel));
    if (!option)
      throw new Error(`Option ${String(choice.nzLabel)} is not visible`);
    option.click();
    await fixture.whenStable();
    return true;
  },
};

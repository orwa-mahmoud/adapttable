import { getDebugNode } from "@angular/core";
import { NzSelectComponent } from "ng-zorro-antd/select";

import type { AngularKitUnderTest } from "../../angular/test/kit/kit";
import { kitFeatures } from "../../angular/test/kit/kitFeatures";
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
  features: kitFeatures,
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

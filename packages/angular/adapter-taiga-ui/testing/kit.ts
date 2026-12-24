import {
  type AngularKitUnderTest,
  kitPartSelector,
} from "../../angular/test/kit/kit";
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
import { chooseTaigaOption } from "../src/taigaTestHelpers";
import { AdaptStatusBarLive } from "../status-bar";

/** The taiga-ui kit as the shared Angular kit suites exercise it. */
export const kit: AngularKitUnderTest = {
  name: "taiga-ui",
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
  kitSelector: kitPartSelector("taiga"),
  async chooseOption(fixture, control, value) {
    if (!(control instanceof HTMLElement) || !control.matches("[tuiSelect]"))
      return false;
    await chooseTaigaOption(fixture, control, value);
    return true;
  },
};

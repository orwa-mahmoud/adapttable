/** The real native kit used by every Angular showcase body. */
import { AdaptDataTable } from "@adapttable/angular-unstyled";
import {
  AdaptAssistantButton,
  AdaptAssistantLanguageChip,
  AdaptTableAssistant,
  agentApproval,
} from "@adapttable/angular-unstyled/assistant";
import { batchEditing } from "@adapttable/angular-unstyled/batch-editing";
import { bulkActions } from "@adapttable/angular-unstyled/bulk-actions";
import { cards } from "@adapttable/angular-unstyled/cards";
import { cellNavigation } from "@adapttable/angular-unstyled/cell-navigation";
import { cellSpan } from "@adapttable/angular-unstyled/cell-span";
import { collapsibleColumnGroups } from "@adapttable/angular-unstyled/column-groups";
import { columnLayout } from "@adapttable/angular-unstyled/column-layout";
import { columnMenu } from "@adapttable/angular-unstyled/column-menu";
import { columnSelectionCheckbox } from "@adapttable/angular-unstyled/column-selection";
import { commandPalette } from "@adapttable/angular-unstyled/command-palette";
import { contextMenu } from "@adapttable/angular-unstyled/context-menu";
import { densityChooser } from "@adapttable/angular-unstyled/density";
import {
  editHistory,
  editing,
  rowEditing,
  undoRedoButtons,
} from "@adapttable/angular-unstyled/editing";
import { exportCsv } from "@adapttable/angular-unstyled/export";
import { extraRows } from "@adapttable/angular-unstyled/extra-rows";
import { filters } from "@adapttable/angular-unstyled/filters";
import { findInTable } from "@adapttable/angular-unstyled/find-in-table";
import { fullscreen } from "@adapttable/angular-unstyled/fullscreen";
import { groupingPanel } from "@adapttable/angular-unstyled/grouping-panel";
import { headerFilters } from "@adapttable/angular-unstyled/header-filters";
import { nestedTable } from "@adapttable/angular-unstyled/nested-table";
import { pinnedSummaryRows } from "@adapttable/angular-unstyled/pinned-summary-rows";
import {
  AdaptPivotPanel,
  pivotTableModel,
} from "@adapttable/angular-unstyled/pivot";
import { print } from "@adapttable/angular-unstyled/print";
import { resizableColumns } from "@adapttable/angular-unstyled/resizable-columns";
import { rowActions } from "@adapttable/angular-unstyled/row-actions";
import { rowAppearance } from "@adapttable/angular-unstyled/row-appearance";
import { rowPinning } from "@adapttable/angular-unstyled/row-pinning";
import { rowReorder } from "@adapttable/angular-unstyled/row-reorder";
import {
  AdaptSavedViewsPanel,
  savedViews,
} from "@adapttable/angular-unstyled/saved-views";
import { search } from "@adapttable/angular-unstyled/search";
import { selection } from "@adapttable/angular-unstyled/selection";
import { selectionStats } from "@adapttable/angular-unstyled/selection-stats";
import { sidePanel } from "@adapttable/angular-unstyled/side-panel";
import { statusBar } from "@adapttable/angular-unstyled/status-bar";
import { tree } from "@adapttable/angular-unstyled/tree";
import { urlState } from "@adapttable/angular-unstyled/url-state";
import { virtualize } from "@adapttable/angular-unstyled/virtualize";

import type { ShowcaseKit } from "../showcaseKit";
import { ShowcaseConnectionField } from "./unstyledConnectionField";
import { ShowcaseLoad, ShowcasePerson } from "./unstyledMobileCells";
import { ShowcaseStatus } from "./unstyledStatus";

/** Components and feature factories are always from this one kit. */
export const kit = {
  key: "unstyled",
  providers: [],
  table: AdaptDataTable,
  statusCell: ShowcaseStatus,
  personCell: ShowcasePerson,
  loadCell: ShowcaseLoad,
  pivotPanel: AdaptPivotPanel,
  assistant: AdaptTableAssistant,
  assistantButton: AdaptAssistantButton,
  connectionField: ShowcaseConnectionField,
  assistantSelect: AdaptAssistantLanguageChip,
  savedViewsPanel: AdaptSavedViewsPanel,
  cards,
  search,
  urlState,
  bulkActions,
  cellNavigation,
  cellSpan,
  collapsibleColumnGroups,
  columnLayout,
  columnMenu,
  columnSelectionCheckbox,
  densityChooser,
  editHistory,
  editing,
  rowEditing,
  undoRedoButtons,
  exportCsv,
  filters,
  groupingPanel,
  headerFilters,
  nestedTable,
  pinnedSummaryRows,
  pivotTableModel,
  resizableColumns,
  rowActions,
  rowPinning,
  rowReorder,
  savedViews,
  tree,
  virtualize,
  batchEditing,
  contextMenu,
  commandPalette,
  extraRows,
  findInTable,
  selection,
  selectionStats,
  rowAppearance,
  statusBar,
  sidePanel,
  fullscreen,
  print,
  agentApproval,
} satisfies ShowcaseKit;

/**
 * `@adapttable/taiga-ui` — the Angular table drawn with native HTML
 * and no styles of its own, over `@adapttable/angular`.
 *
 * Feature factories live on secondary entries (`bulk-actions`, `filters`,
 * …); import them from those paths.
 *
 * @packageDocumentation
 */
export { AdaptFilterChips } from "./components/activeFilterChips";
export {
  AdaptAutoFilterForm,
  booleanFilterWidget,
  checklistFilterWidget,
  multiSelectFilterWidget,
  rangeFilterWidget,
  selectFilterWidget,
  textFilterWidget,
} from "./components/autoFilterForm";
export { AdaptBulkBar } from "./components/bulkActionBar";
export {
  AdaptColumnGroupButton,
  AdaptColumnGroupToggle,
} from "./components/columnGroupToggle";
export { AdaptColumnHeaderRename } from "./components/columnHeaderRename";
export { AdaptColumnMenu } from "./components/columnMenu";
export {
  AdaptColumnSelectBox,
  AdaptColumnSelectCheckbox,
} from "./components/columnSelectCheckbox";
export { AdaptDesktopTable } from "./components/desktopTable";
export {
  AdaptCheckboxCellEditor,
  AdaptEditableCell,
  AdaptNativeCellEditor,
} from "./components/editableCell";
export { AdaptErrorState } from "./components/errorState";
export { AdaptExpandToggle } from "./components/expandToggle";
export {
  AdaptFillHandle,
  AdaptFillHandleControl,
} from "./components/fillHandle";
export { AdaptFilterDrawer, AdaptFiltersForm } from "./components/filterPanel";
export { AdaptFilterPopover } from "./components/filterPopover";
export { AdaptFiltersControl } from "./components/filtersControl";
export {
  AdaptGroupHeaderCard,
  AdaptGroupHeaderRow,
  AdaptGroupMore,
} from "./components/groupHeader";
export { AdaptGroupingPanel } from "./components/groupingPanel";
export { type MenuPopover, menuPopover } from "./components/menuPopover";
export { AdaptMobileCards } from "./components/mobileCards";
export {
  OVERLAY_Z,
  placeOverlayBelowTrigger,
} from "./components/overlayPlacement";
export { AdaptPaginationFooter } from "./components/paginationFooter";
export { AdaptPivotPanel } from "./components/pivotPanel";
export { AdaptPivotRowHeader } from "./components/pivotRowHeader";
export { AdaptRowActions } from "./components/rowActionButtons";
export { AdaptSavedViewsMenu } from "./components/savedViewsMenu";
export { AdaptSavedViewsPanel } from "./components/savedViewsPanel";
export { AdaptSearchField } from "./components/searchField";
export { AdaptSelectionCheckbox } from "./components/selectionCheckbox";
export { AdaptSortChoice } from "./components/sortChoice";
export { AdaptTableRegion } from "./components/tableRegion";
export { AdaptTableSkeleton } from "./components/tableSkeleton";
export {
  AdaptDensityButton,
  AdaptExportButton,
  AdaptFullscreenButton,
  AdaptPrintButton,
  AdaptUndoRedoButtons,
} from "./components/toolbarExtras";
export {
  AdaptTreeButton,
  AdaptTreeCell,
  AdaptTreeToggle,
  type TreeCellSlotProps,
} from "./components/treeControls";
export {
  AdaptDataTable,
  type BodyCellView,
  type BodyRow,
  type BodySlot,
  type RowActionsCell,
  type TableView,
} from "./dataTable";
export type { FiltersMode, FiltersView } from "./tableFilters";
export { AdaptTaigaRoot, provideAdaptTaiga } from "./taigaRoot";
export type { DataTableClassNames } from "./types";

/** @internal Native controls shared by secondary entries. */
export { TAIGA_CONTROLS as ɵTAIGA_CONTROLS } from "./taigaControls";
/** @internal Makes the shared labels pipe referenceable across entry points. */
export { AdaptTaigaLabels as ɵAdaptTaigaLabels } from "./selectLabels";

/** @internal Lifts the right-click menu, which has an entry of its own. */
export { AdaptTopLayer as ɵAdaptTopLayer } from "./topLayer";

/** @internal Makes native popup labels referenceable across entry points. */
export { AdaptTaigaDropdownLabel as ɵAdaptTaigaDropdownLabel } from "./taigaDropdownLabel";
/** @internal The hint `rowActions()` brings, from an entry of its own. */
export { AdaptRowActionHint as ɵAdaptRowActionHint } from "./components/rowActionHint";

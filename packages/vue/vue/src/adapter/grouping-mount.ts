/** Grouping feature mount hook for custom kits — off the plain table adapter first load. */
export { mountGrouping } from "../features/grouping";

/** Types the exports above hand back, nameable from this entry. */
export type { SummaryRowFn } from "../aggregate/aggregate";
export type { Attrs } from "../attrs";
export type {
  CellContext,
  ColumnDef,
  ColumnGroup,
  ColumnInput,
  ComponentRenderer,
  FooterContext,
  HeaderContext,
  Renderer,
  RenderFunction,
} from "../columnDef";
export type {
  ColumnLayout,
  ColumnLayoutOptions,
} from "../columns/columnLayout";
export type {
  DirtyEdits,
  EditHistoryHandle,
  EditHistoryOptions,
  TableEditingOptions,
} from "../editing/editingModels";
export type {
  ComposedFeature,
  FeatureMountContext,
  TableFeature,
  TableFeatureHost,
} from "../features/tableFeature";
export type { FeatureState } from "../featureState";
export type {
  GroupRowModel,
  RowDetailModel,
  TableGrouping,
  TableRowDetail,
  TableTree,
  TreeCellModel,
} from "../hierarchy/models";
export type { TableRowInventory } from "../hierarchy/rowInventory";
export type {
  RowActionControl,
  RowActionControlsInput,
  RowActionControlsProjector,
  TableBodyProjection,
  TableBodyProjectionInput,
  TableBodyProjector,
} from "../layout/modelChannels";
export type {
  DesktopTableModel,
  MobileCardsModel,
  TableBodySlot,
  TableCellModel,
  TableHeaderModel,
  TableRowModel,
} from "../layout/tableModels";
export type {
  TableSummaryCellModel,
  TableSummaryModel,
} from "../layout/tableSummaryModel";
export type { SelectionCheckboxAttrs } from "../selection/checkboxControl";
export type { RowSelection } from "../selection/selection";
export type { SourceViewportOptions } from "../source/sourceLifecycle";
export type { UseFrontendDataOptions } from "../source/useFrontendData";
export type { MaybeRefOrGetterOptional } from "../store";
export type { UseTableUrlStateOptions } from "../url/useTableUrlState";
export type {
  TableRail,
  useDataTable,
  UseDataTableOptions,
  UseDataTableResult,
} from "../useDataTable";
export type {
  ResolvedTableOptions,
  UseDataTableShellOptions,
} from "../useDataTableShell";

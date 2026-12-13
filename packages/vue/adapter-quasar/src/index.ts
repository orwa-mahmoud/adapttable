import "./styles.css";

export { default as DataTable } from "./DataTable.vue";
export type {
  CellContext,
  CellEdit,
  ColumnDef,
  ColumnGroup,
  ColumnInput,
  DataTableHandle,
  FooterContext,
  HeaderContext,
  SummaryRowFn,
  TableDensity,
  TableSource,
} from "@adapttable/vue";
export type {
  DataTableClassNames,
  DataTableProps,
  DataTableSlots,
} from "@adapttable/vue/adapter";
export type { CellRange } from "@adapttable/vue/adapter";
export { PaginationFooter } from "./table/surface";
export type { PaginationFooterProps } from "@adapttable/vue/adapter";

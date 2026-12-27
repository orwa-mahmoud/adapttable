/** Opt-in xlsx integration. */
export type { ExportXlsxOptions } from "./export-xlsx";
export { exportXlsx } from "./export-xlsx";
export { buildTableXlsx, xlsxWriter } from "@adapttable/core/xlsx";

// Types this entry's own signatures hand back.
export type {
  NoCall,
  RowTypedFeature,
  StaticFeatureHost,
  StaticTableFeature,
} from "./features/tableFeature";
export type * from "./signatureTypes";

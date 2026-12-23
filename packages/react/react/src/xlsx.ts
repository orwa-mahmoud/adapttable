/**
 * Opt-in XLSX export: the export feature with core's XLSX writer, and core's
 * XLSX helpers.
 */
export { exportXlsx, type ExportXlsxOptions } from "./features/export-xlsx";
export { buildTableXlsx, xlsxWriter } from "@adapttable/core/xlsx";

// Types this entry's own signatures hand back, named from their owning entry.
export type { StaticExportCsvOptions } from "./features/export-csv";
export type {
  FeatureProviderContribution,
  FeatureProviderProps,
  FeatureRender,
} from "./features/providers";
export type {
  FeatureMountContext,
  NoCall,
  RowTypedFeature,
  StaticFeatureHost,
  StaticFeatureMountContext,
  StaticTableFeature,
  TableFeature,
  TableFeatureHost,
} from "./features/tableFeature";
export type { SidePanelEntry } from "./layout/SidePanelChrome";

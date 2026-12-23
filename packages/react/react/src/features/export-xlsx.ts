/**
 * XLSX export — the export feature with core's XLSX writer.
 */

import { type ExportCsvOptions } from "@adapttable/core";
import { deferredXlsxWriter } from "@adapttable/core/export";

import { exportCsv, type StaticExportCsvOptions } from "./export-csv";
import type {
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "./tableFeature";

/**
 * Options for {@link exportXlsx}: the export's scope, columns and file name.
 *
 * @public
 */
export type ExportXlsxOptions<TRow> = Omit<ExportCsvOptions<TRow>, "writer">;

/** The row is the table's own when the feature is written inside it. @public */
export function exportXlsx<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Add XLSX export of the current view, with options that name no row.
 *
 * @public
 */
export function exportXlsx(
  options?: boolean | Omit<StaticExportCsvOptions, "writer">
): StaticTableFeature;
/**
 * Add XLSX export of the current view.
 *
 * @param options - `true`, `false`, or the export's scope, columns and file name.
 * @returns The feature.
 *
 * @public
 */
export function exportXlsx<TRow>(
  options?: boolean | ExportXlsxOptions<TRow>
): TableFeature<TRow>;
export function exportXlsx<TRow>(
  options: boolean | ExportXlsxOptions<TRow> = true
): TableFeature<TRow> {
  return exportCsv<TRow>(
    options === false
      ? false
      : { ...(options === true ? {} : options), writer: deferredXlsxWriter() }
  );
}

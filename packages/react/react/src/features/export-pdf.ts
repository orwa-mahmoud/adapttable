/**
 * PDF export — the export feature with core's PDF writer.
 */

import { type ExportCsvOptions } from "@adapttable/core";
import { deferredPdfWriter } from "@adapttable/core/export";

import { exportCsv, type StaticExportCsvOptions } from "./export-csv";
import type {
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "./tableFeature";

/**
 * Options for {@link exportPdf}: the export's scope, columns and file name.
 *
 * @public
 */
export type ExportPdfOptions<TRow> = Omit<ExportCsvOptions<TRow>, "writer">;

/** The row is the table's own when the feature is written inside it. @public */
export function exportPdf<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/**
 * Add PDF export of the current view, with options that name no row.
 *
 * @public
 */
export function exportPdf(
  options?: boolean | Omit<StaticExportCsvOptions, "writer">
): StaticTableFeature;
/**
 * Add PDF export of the current view.
 *
 * @param options - `true`, `false`, or the export's scope, columns and file name.
 * @returns The feature.
 *
 * @public
 */
export function exportPdf<TRow>(
  options?: boolean | ExportPdfOptions<TRow>
): TableFeature<TRow>;
export function exportPdf<TRow>(
  options: boolean | ExportPdfOptions<TRow> = true
): TableFeature<TRow> {
  return exportCsv<TRow>(
    options === false
      ? false
      : { ...(options === true ? {} : options), writer: deferredPdfWriter() }
  );
}

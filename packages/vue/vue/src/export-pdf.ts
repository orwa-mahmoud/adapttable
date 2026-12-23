import { deferredPdfWriter } from "@adapttable/core/export";
/** Optional PDF export; the writer stays outside the base and CSV entries. */
import type {
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "@adapttable/vue";

import { exportCsv, type ExportCsvOptions } from "./export-csv";

/** Export scope, columns, filename and host hooks, with the PDF writer fixed. @public */
export type ExportPdfOptions<TRow> = Omit<ExportCsvOptions<TRow>, "writer">;

/** Use the shared export controller to create a PDF document. @public */
export function exportPdf(options?: boolean): StaticTableFeature;
/** The row is the table's own when the feature is written inside it. @public */
export function exportPdf<TRow>(...form: NoCall): RowTypedFeature<TRow>;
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

import type {
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "@adapttable/vue";
import {
  exportPdf as bindingExportPdf,
  type ExportPdfOptions,
} from "@adapttable/vue/pdf";

import { withNativeExport } from "./actions/withNativeExport";

/** Export the current view as PDF with native toolbar and progress controls. @public */
export function exportPdf(options?: boolean): StaticTableFeature;
/** The row is the table's own when the feature is written inside it. @public */
export function exportPdf<TRow>(...form: NoCall): RowTypedFeature<TRow>;
export function exportPdf<TRow>(
  options?: boolean | ExportPdfOptions<TRow>
): TableFeature<TRow>;
export function exportPdf<TRow>(
  options: boolean | ExportPdfOptions<TRow> = true
): TableFeature<TRow> {
  return withNativeExport(bindingExportPdf<TRow>(options));
}
export type { ExportPdfOptions } from "@adapttable/vue/pdf";
export {
  buildPrintDocument,
  buildPrintTableHtml,
  buildTablePdf,
  openPrintLayout,
  pdfWriter,
  printStyles,
  printTable,
} from "@adapttable/vue/pdf";

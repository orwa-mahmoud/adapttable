/** Opt-in pdf integration. */
export type { ExportPdfOptions } from "./export-pdf";
export { exportPdf } from "./export-pdf";
export type {
  PdfWriterOptions,
  PrintLayoutOptions,
  PrintPageBreak,
  PrintPageSize,
} from "@adapttable/core/pdf";
export {
  buildPrintDocument,
  buildPrintTableHtml,
  buildTablePdf,
  openPrintLayout,
  pdfWriter,
  printStyles,
  printTable,
} from "@adapttable/core/pdf";

// Types this entry's own signatures hand back.
export type {
  NoCall,
  RowTypedFeature,
  StaticFeatureHost,
  StaticTableFeature,
} from "./features/tableFeature";
export type * from "./signatureTypes";

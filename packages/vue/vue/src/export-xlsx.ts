import { deferredXlsxWriter } from "@adapttable/core/export";
/** Optional XLSX export; the writer stays outside the base and CSV entries. */
import type {
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "@adapttable/vue";

import { exportCsv, type ExportCsvOptions } from "./export-csv";

/** Export scope, columns, filename and host hooks, with the XLSX writer fixed. @public */
export type ExportXlsxOptions<TRow> = Omit<ExportCsvOptions<TRow>, "writer">;

/** Use the shared export controller to create a XLSX document. @public */
export function exportXlsx(options?: boolean): StaticTableFeature;
/** The row is the table's own when the feature is written inside it. @public */
export function exportXlsx<TRow>(...form: NoCall): RowTypedFeature<TRow>;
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

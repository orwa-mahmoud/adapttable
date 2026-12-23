import type {
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "@adapttable/vue";
import {
  exportCsv as bindingExportCsv,
  type ExportCsvOptions,
} from "@adapttable/vue/features";

import { withQuasarExport } from "./export/withQuasarExport";

/** CSV export with native Quasar toolbar and progress controls. */
export function exportCsv(options?: boolean): StaticTableFeature;
/** The row is the table's own when the feature is written inside it. @public */
export function exportCsv<TRow>(...form: NoCall): RowTypedFeature<TRow>;
export function exportCsv<TRow>(
  options?: boolean | ExportCsvOptions<TRow>
): TableFeature<TRow>;
export function exportCsv<TRow>(
  options: boolean | ExportCsvOptions<TRow> = true
): TableFeature<TRow> {
  return withQuasarExport(bindingExportCsv<TRow>(options));
}
export type { ExportCsvOptions } from "@adapttable/vue/features";

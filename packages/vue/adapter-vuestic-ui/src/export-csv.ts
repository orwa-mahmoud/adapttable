import type {
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "@adapttable/vue";
import {
  exportCsv as bindingExport,
  type ExportCsvOptions,
} from "@adapttable/vue/features";

import { withVuesticExport } from "./export/withVuesticExport";

/** Export the current view as CSV through the binding's cancellable export model. */
export function exportCsv(options?: boolean): StaticTableFeature;
/** The row is the table's own when the feature is written inside it. @public */
export function exportCsv<TRow>(...form: NoCall): RowTypedFeature<TRow>;
export function exportCsv<TRow>(
  options?: boolean | ExportCsvOptions<TRow>
): TableFeature<TRow>;
export function exportCsv<TRow>(
  options: boolean | ExportCsvOptions<TRow> = true
): TableFeature<TRow> {
  return withVuesticExport(bindingExport<TRow>(options));
}
export type { ExportCsvOptions } from "@adapttable/vue/features";

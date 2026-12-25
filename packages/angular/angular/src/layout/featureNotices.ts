/**
 * The composed features that cannot run, each with what to tell the reader.
 * Every feature that can be refused brings this, and so does the status strip
 * that prints it, so a plain table never loads it.
 */
import type { ExportCsvOptions } from "@adapttable/core";
import {
  applyFeatureNoticesAttribute,
  chromeFeatureNotices,
  type FeatureNotice,
} from "@adapttable/core/binding";

import type { DataTable } from "../dataTable";

/**
 * Reads the features that cannot run, and names them on the table's root.
 *
 * @public
 */
export interface FeatureNoticesImplementation {
  /** The notices of one table under its composed options. */
  readonly collect: <TRow>(
    table: Pick<DataTable<TRow>, "source" | "columns" | "labels">,
    options: Readonly<Record<string, unknown>>
  ) => readonly FeatureNotice[];
  /** Writes the active kinds onto the root, or removes the attribute. */
  readonly mark: (
    root: HTMLElement | null,
    notices: readonly FeatureNotice[]
  ) => void;
}

/** Grouping keys from a feature patch, which may be one key or a list. */
function groupByKeys(value: unknown): readonly string[] {
  if (typeof value === "string") return [value];
  if (!Array.isArray(value)) return [];
  return value as readonly string[];
}

/**
 * The binding's notices.
 *
 * @public
 */
export const FEATURE_NOTICES: FeatureNoticesImplementation = {
  collect: <TRow>(
    table: Pick<DataTable<TRow>, "source" | "columns" | "labels">,
    options: Readonly<Record<string, unknown>>
  ) => {
    const keys = groupByKeys(options.groupBy);
    return chromeFeatureNotices({
      options: {
        virtualize: options.virtualize === true,
        onCellEdit: options.onCellEdit,
        rowEditing: options.rowEditing === true,
        onRowEdit: options.onRowEdit,
        batchEditing: options.batchEditing === true,
        onBatchEdit: options.onBatchEdit,
        exportCsv: options.exportCsv as
          boolean | ExportCsvOptions<TRow> | undefined,
        pinnedRowIds: options.pinnedRowIds,
        onPinnedRowIdsChange: options.onPinnedRowIdsChange,
      },
      source: table.source(),
      groupByKeys: keys,
      rowReorderRequested:
        options.rowReorder != null && options.rowReorder !== false,
      nestedArmed:
        keys.length > 0 || options.tree != null || options.nestedTable != null,
      hasEditableColumn: table
        .columns()
        .some((column) => column.editable != null),
      labels: table.labels(),
    });
  },
  mark: applyFeatureNoticesAttribute,
};

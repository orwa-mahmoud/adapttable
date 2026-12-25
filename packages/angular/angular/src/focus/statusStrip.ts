/**
 * What the status strip shows for a table. `statusBar()` and
 * `selectionStats()` bring it, so a table without a strip never loads it.
 */
import type { SelectionStats, TableLabels } from "@adapttable/core";
import type { FeatureNotice } from "@adapttable/core/binding";
import type { Signal } from "@angular/core";

import type { DataTable } from "../dataTable";
import type { RowSelection } from "../selection/selection";
import type { GridFocus } from "./gridFocus";
import { selectionStatsOf } from "./selectionStats";

/**
 * What a table hands its status strip.
 *
 * @public
 */
export interface StatusStripInput<TRow> {
  readonly table: Pick<
    DataTable<TRow>,
    "source" | "columns" | "windowStart" | "labels"
  >;
  readonly selection: Pick<RowSelection, "state" | "selectedCount"> | undefined;
  readonly grid: Pick<GridFocus<TRow>, "range"> | undefined;
  /** The rows in the order they are drawn. */
  readonly drawnRows: Signal<readonly TRow[]>;
}

/**
 * The props a kit's status strip draws.
 *
 * @public
 */
export interface StatusStripProps {
  /** Whether `statusBar()` asked for the row and selection counts. */
  readonly enabled: boolean;
  readonly shown: number;
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly selected: number;
  /** The figures of the selected cells, from `selectionStats()`. */
  readonly stats: SelectionStats | null;
  readonly labels: Required<TableLabels>;
  readonly notices: readonly FeatureNotice[];
}

/**
 * The status strip's props for one table.
 *
 * @param input - See {@link StatusStripInput}.
 * @param options - The composed options.
 * @param notices - The composed features that cannot run.
 * @returns The props.
 *
 * @public
 */
export function statusStrip<TRow>(
  input: StatusStripInput<TRow>,
  options: Readonly<Record<string, unknown>>,
  notices: readonly FeatureNotice[]
): StatusStripProps {
  const { table, selection, grid } = input;
  const source = table.source();
  return {
    enabled: options.statusBar === true,
    shown: source.rows.length,
    page: source.page,
    limit: source.limit,
    total: source.total,
    selected: selection?.state().allMatching
      ? source.total
      : (selection?.selectedCount() ?? 0),
    stats:
      options.selectionStats === true
        ? selectionStatsOf({
            enabled: true,
            range: grid?.range() ?? null,
            rows: input.drawnRows(),
            columns: table.columns(),
            firstRowIndex: table.windowStart(),
          })
        : null,
    labels: table.labels(),
    notices,
  };
}

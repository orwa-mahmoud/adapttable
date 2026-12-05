/**
 * A filtered and sorted snapshot that never builds groups or totals.
 *
 * `createIncrementalView` keeps grouping available, so a program that only
 * applies a patch log still loads it. This door evaluates the same query
 * and names none of the grouping settings.
 */
import type { RowPatch, RowPatchLog } from "../contracts/rows";
import { groupsOrTotalsRequested } from "../grouping/groupKeys";
import {
  applyPatchLog,
  evaluated,
  evaluateRows,
  reconfigureView,
} from "./evaluator";
import type { IncrementalView, IncrementalViewConfig } from "./incremental";
import { applyRowPatchesWithLog } from "./patch";
import { definedConfigPatch } from "./rowQuery";

/**
 * A flat snapshot: the source rows, the rows the query keeps, and their
 * sorted order.
 *
 * @public
 */
export interface FlatIncrementalView<TRow> {
  /** Source rows after patches. */
  readonly rows: readonly TRow[];
  /** After search and filters. */
  readonly filtered: readonly TRow[];
  /** After sort, or `filtered` when unsorted. */
  readonly sorted: readonly TRow[];
}

/**
 * Filter and sort settings for a flat snapshot.
 *
 * Grouping, a summary row and aggregate specs are not fields here, so a
 * config that names them does not compile.
 *
 * @public
 */
export interface FlatIncrementalConfig<TRow> {
  /** How a row's id is derived; the table's own `rowKey`. */
  getRowId: (row: TRow) => string;
  /** Project a row to its searchable text. */
  getSearchText?: (row: TRow) => string;
  /** Active search term. Empty or omitted means no search. */
  search?: string;
  /** Client-side extra-filter predicate. */
  filterFn?: (
    row: TRow,
    extra: Readonly<Record<string, string | number | boolean | null>>
  ) => boolean;
  /** The extra-filter bag `filterFn` reads. */
  extra?: Readonly<Record<string, string | number | boolean | null>>;
  /** Active locale tag for sort values. */
  locale?: string;
  /** Override a column's sort value. */
  getSortValue?: (
    row: TRow,
    columnKey: string
  ) => string | number | boolean | null | undefined;
  /** Single-column sort. Ignored when `sortLevels` is non-empty. */
  sortBy?: string;
  /** Single-column sort direction. */
  sortDir?: "asc" | "desc";
  /** Multi-column sort chain. Supersedes `sortBy` and `sortDir`. */
  sortLevels?: readonly { key: string; dir: "asc" | "desc" }[];
}

/**
 * One change to a flat row set: insert, update, upsert, remove or rekey.
 *
 * @public
 */
export type FlatRowPatch<TRow> =
  | { type: "insert"; row: TRow; at?: number }
  | { type: "update"; id: string; changes: Partial<TRow> }
  | { type: "upsert"; row: TRow }
  | { type: "remove"; id: string }
  | { type: "rekey"; id: string; changes: Partial<TRow> };

/**
 * How flat row patches are read.
 *
 * @public
 */
export interface FlatRowPatchOptions {
  /** Read an update that gives the row a new id as a rekey. */
  readonly rekeyUpdates?: boolean;
}

/**
 * A patch log the host already applied, continued by the flat snapshot.
 *
 * @public
 */
export interface FlatRowPatchLog<TRow> {
  /** The row set after the patches. */
  rows: readonly TRow[];
  /** Empty when nothing changed. */
  events: readonly { type: string; id: string; index: number }[];
}

function asConfig<TRow>(
  config: FlatIncrementalConfig<TRow>
): IncrementalViewConfig<TRow> {
  return config as IncrementalViewConfig<TRow>;
}

function asView<TRow>(view: FlatIncrementalView<TRow>): IncrementalView<TRow> {
  return view as IncrementalView<TRow>;
}

function assertFlat<TRow>(config: IncrementalViewConfig<TRow>): void {
  if (
    !groupsOrTotalsRequested(
      config.groupBy,
      config.summaryRow,
      config.aggregateSpec
    )
  ) {
    return;
  }
  throw new Error(
    "createFlatIncrementalView filters and sorts only; createIncrementalView keeps grouping and totals"
  );
}

/**
 * Build a filtered and sorted snapshot. Grouping settings are not part of
 * the config type. A groupBy that names a key, a summary row, or an
 * aggregate spec is refused; an empty groupBy is no grouping, the same as
 * `createIncrementalView`.
 *
 * @public
 */
export function createFlatIncrementalView<TRow>(
  rows: readonly TRow[],
  config: FlatIncrementalConfig<TRow>
): FlatIncrementalView<TRow> {
  const full = asConfig(config);
  assertFlat(full);
  return evaluateRows(rows, full, undefined);
}

/**
 * Merge a new filter or sort into a flat snapshot.
 *
 * Same merge as `configureIncrementalView`: a query change rebuilds the
 * filtered and sorted rows, and a patch that changes nothing returns the
 * same view.
 *
 * @public
 */
export function configureFlatIncrementalView<TRow>(
  view: FlatIncrementalView<TRow>,
  patch: Partial<FlatIncrementalConfig<TRow>>
): FlatIncrementalView<TRow> {
  const current = asView(view);
  const evaluation = evaluated(current, "configureFlatIncrementalView");
  const nextPatch = patch as Partial<IncrementalViewConfig<TRow>>;
  assertFlat({
    ...evaluation.config,
    ...definedConfigPatch(nextPatch),
  });
  return reconfigureView(current, nextPatch, [], "in place");
}

/**
 * Continue a flat snapshot from row patches.
 *
 * @public
 */
export function applyFlatRowPatches<TRow>(
  view: FlatIncrementalView<TRow>,
  patches: readonly FlatRowPatch<TRow>[],
  options: FlatRowPatchOptions = {}
): FlatIncrementalView<TRow> {
  const current = asView(view);
  const evaluation = evaluated(current, "applyFlatRowPatches");
  assertFlat(evaluation.config);
  return applyPatchLog(
    current,
    applyRowPatchesWithLog(
      current.rows,
      patches as readonly RowPatch<TRow>[],
      evaluation.config.getRowId,
      options
    )
  );
}

/**
 * Continue a flat snapshot from a log the host already applied.
 *
 * @public
 */
export function applyFlatRowPatchLog<TRow>(
  view: FlatIncrementalView<TRow>,
  log: FlatRowPatchLog<TRow>
): FlatIncrementalView<TRow> {
  const current = asView(view);
  assertFlat(evaluated(current, "applyFlatRowPatchLog").config);
  return applyPatchLog(current, log as RowPatchLog<TRow>);
}

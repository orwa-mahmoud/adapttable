/**
 * A filtered and sorted snapshot that never builds groups or totals.
 *
 * `createIncrementalView` keeps grouping available, so a program that only
 * applies a patch log still loads it. This door evaluates the same query
 * and refuses a config that asks for groups or totals.
 */
import type { RowPatch, RowPatchLog, RowPatchOptions } from "../contracts/rows";
import { applyPatchLog, evaluated, evaluateRows } from "./evaluator";
import type { IncrementalView, IncrementalViewConfig } from "./incremental";
import { applyRowPatchesWithLog } from "./patch";

function asksForDerivedWork<TRow>(
  config: IncrementalViewConfig<TRow>
): boolean {
  const groupBy = config.groupBy;
  const grouped =
    typeof groupBy === "string"
      ? groupBy !== ""
      : groupBy !== undefined && groupBy.length > 0;
  return (
    grouped ||
    config.summaryRow !== undefined ||
    config.aggregateSpec !== undefined
  );
}

function assertFlat<TRow>(config: IncrementalViewConfig<TRow>): void {
  if (!asksForDerivedWork(config)) return;
  throw new Error(
    "createFlatIncrementalView filters and sorts only; createIncrementalView keeps grouping and totals"
  );
}

/**
 * Build a filtered and sorted snapshot. A config that groups or totals is
 * rejected; that work stays on `createIncrementalView`.
 *
 * @public
 */
export function createFlatIncrementalView<TRow>(
  rows: readonly TRow[],
  config: IncrementalViewConfig<TRow>
): IncrementalView<TRow> {
  assertFlat(config);
  return evaluateRows(rows, config, undefined);
}

/**
 * Continue a flat snapshot from row patches.
 *
 * @public
 */
export function applyFlatRowPatches<TRow>(
  view: IncrementalView<TRow>,
  patches: readonly RowPatch<TRow>[],
  options: RowPatchOptions = {}
): IncrementalView<TRow> {
  const evaluation = evaluated(view, "applyFlatRowPatches");
  assertFlat(evaluation.config);
  return applyPatchLog(
    view,
    applyRowPatchesWithLog(
      view.rows,
      patches,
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
  view: IncrementalView<TRow>,
  log: RowPatchLog<TRow>
): IncrementalView<TRow> {
  assertFlat(evaluated(view, "applyFlatRowPatchLog").config);
  return applyPatchLog(view, log);
}

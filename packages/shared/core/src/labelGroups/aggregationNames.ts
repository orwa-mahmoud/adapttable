/**
 * What the table calls each built-in aggregation, wherever a control or a
 * header names one.
 */
import type { AggregateName } from "../contracts/columns";
import type { TableLabels } from "../types";

/**
 * Each built-in aggregation's name in the table's language.
 *
 * @param labels - Resolved labels.
 * @returns The names, by aggregation.
 *
 * @public
 */
export function aggregationNames(
  labels: Pick<
    Required<TableLabels>,
    | "selectionSum"
    | "groupingAverage"
    | "selectionCount"
    | "selectionMin"
    | "selectionMax"
  >
): Readonly<Record<AggregateName, string>> {
  return {
    sum: labels.selectionSum,
    avg: labels.groupingAverage,
    count: labels.selectionCount,
    min: labels.selectionMin,
    max: labels.selectionMax,
  };
}

/**
 * What the table calls each built-in aggregation, wherever a control or a
 * header names one.
 */
import type { ResolvedAggregateOperation } from "../aggregate/aggregatable";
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

/**
 * What one operation is called: a built-in one by the table's own name, one a
 * column declared by the label its host wrote.
 */
export function aggregationName(
  operation: Pick<ResolvedAggregateOperation, "id" | "builtIn" | "label">,
  labels: Parameters<typeof aggregationNames>[0]
): string {
  if (!operation.builtIn) return operation.label ?? operation.id;
  const named: Partial<Record<string, string>> = aggregationNames(labels);
  return named[operation.id] ?? operation.id;
}

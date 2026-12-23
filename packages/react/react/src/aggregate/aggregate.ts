/**
 * The React face of the neutral `aggregate` helper.
 */

import {
  type AggregateOptions,
  type AggregateSpec,
  type ColumnMetadata,
} from "@adapttable/core";
import { aggregate as neutralAggregate } from "@adapttable/core/grouping";

import type { ColumnDef } from "../columnDef";
import type { SummaryRowFn } from "../props";

/**
 * Build a summary mapper from a per-column aggregate spec.
 *
 * `@adapttable/core` exports the same helper typed with its neutral
 * `DisplayValue` (`unknown`), because a non-React binding may store whatever
 * it renders. Here the cells are React's, so the mapper is a
 * {@link SummaryRowFn} and drops straight into `summaryRow` or
 * `groupAggregates`.
 *
 * @public
 */
export function aggregate<TRow>(
  spec: AggregateSpec,
  options: Omit<AggregateOptions<TRow>, "columns"> & {
    /**
     * The table's columns, so values resolve through `sortValue` exactly as
     * sorting and grouping do. They also tell the mapper its row type.
     */
    columns?: readonly ColumnDef<TRow>[] | readonly ColumnMetadata<TRow>[];
  } = {}
): SummaryRowFn<TRow> {
  // Same object, one narrower declaration: every value the neutral helper
  // produces is a string, a number or whatever a custom aggregator returned,
  // and React renders all of those.
  return neutralAggregate<TRow>(spec, options) as SummaryRowFn<TRow>;
}

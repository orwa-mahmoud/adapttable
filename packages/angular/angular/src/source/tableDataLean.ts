/**
 * The table data controller for a table that composes its features: the
 * tiers and the filter runtime of `injectTableData`, with no filter engine
 * of its own.
 */
import { assertInInjectionContext, inject, Injector } from "@angular/core";

import {
  type TableDataOptions,
  type TableDataResult,
  tableDataWith,
} from "./tableData";

/**
 * Resolve a table's data tier as `injectTableData` does, building filters
 * only with the `engine` it is given. A table whose filters feature is not
 * composed passes none, and never loads the filter engine.
 *
 * @param options - See {@link TableDataOptions}.
 * @returns The source and the filter runtime.
 *
 * @public
 */
export function injectTableDataLean<TRow>(
  options: TableDataOptions<TRow>
): TableDataResult<TRow> {
  if (!options.injector) assertInInjectionContext(injectTableDataLean);
  return tableDataWith(
    options,
    () => options.engine,
    options.injector ?? inject(Injector)
  );
}

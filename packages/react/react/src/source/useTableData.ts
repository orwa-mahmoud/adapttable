/**
 * Headless data-tier hook — includes the filter engine.
 *
 * `<DataTable>` uses {@link useTableDataLean} instead, so a three-prop
 * table never downloads this module.
 */

"use no memo";

import {
  type UseTableDataOptions,
  type UseTableDataResult,
  useTableDataWithEngine,
} from "./useTableDataImpl";

export type {
  TableQueryHandler,
  UseTableDataOptions,
  UseTableDataResult,
} from "./useTableDataImpl";
export { isDeclarativeFilters } from "@adapttable/core/binding";

import { FILTER_ENGINE_IMPL } from "@adapttable/core/binding";

/**
 * Resolve the table's data tier and the declarative-filter runtime.
 *
 * @public
 */
export function useTableData<TRow>(
  options: UseTableDataOptions<TRow>
): UseTableDataResult<TRow> {
  return useTableDataWithEngine(options, FILTER_ENGINE_IMPL);
}

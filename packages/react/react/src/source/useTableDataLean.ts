/**
 * Data-tier hook for `<DataTable>`: search / sort / page, no filter engine
 * unless `filters()` published one, and no address unless a feature keeps the
 * view in it.
 */

import { FILTER_ENGINE } from "../features/filterEngineKey";
import { useFeatureState } from "../features/providers";
import {
  type UseTableDataOptions,
  type UseTableDataResult,
  useTableDataWithEngine,
} from "./useTableDataImpl";
import { useTableRows } from "./useTableRows";

/**
 * Same contract as {@link useTableData}, without a static filter-engine import.
 *
 * @public
 */
export function useTableDataLean<TRow>(
  options: Omit<UseTableDataOptions<TRow>, "urlAdapter" | "urlSync" | "urlKey">
): UseTableDataResult<TRow> {
  return useTableDataWithEngine(
    options,
    useFeatureState(FILTER_ENGINE),
    useTableRows
  );
}

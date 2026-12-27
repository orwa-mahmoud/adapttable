import { featureOptionsOf } from "@adapttable/angular";
import { assertInInjectionContext, type Signal } from "@angular/core";

import {
  composesDetail,
  type RowDetailInjectOptions,
  rowDetailOver,
  type TableRowDetail,
} from "./rowDetailModel";

export { AdaptRowDetail } from "./nestedTable";
export type { RowDetailInjectOptions, TableRowDetail } from "./rowDetailModel";

/**
 * The live row detail while `rowDetail()` or `nestedTable()` is composed,
 * `undefined` when neither is.
 *
 * @param options - See {@link RowDetailInjectOptions}.
 * @returns The model as a signal, or `undefined` when neither is composed.
 *
 * @public
 */
export function injectRowDetail<TRow>(
  options: RowDetailInjectOptions
): Signal<TableRowDetail<TRow>> | undefined {
  if (composesDetail(options) && !options.injector)
    assertInInjectionContext(injectRowDetail);
  const declared = featureOptionsOf(options.features);
  return rowDetailOver(options, () => declared);
}

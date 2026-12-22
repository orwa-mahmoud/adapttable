/** A row model with fields added or replaced, its lazy fields kept lazy. */
import type { TableRowModel } from "../layout/tableModels";

/**
 * A row model with fields added or replaced. The row's own getters stay
 * getters, so what it reads lazily is still read when it is drawn; `getters`
 * add fields of that kind.
 */
export function withRowFields<TRow>(
  row: TableRowModel<TRow>,
  fields: Partial<TableRowModel<TRow>>,
  getters: Readonly<Record<string, () => unknown>> = {}
): TableRowModel<TRow> {
  const descriptors: PropertyDescriptorMap = {
    ...Object.getOwnPropertyDescriptors(row),
  };
  for (const [key, value] of Object.entries(fields))
    descriptors[key] = { value, enumerable: true, configurable: true };
  for (const [key, get] of Object.entries(getters))
    descriptors[key] = { get, enumerable: true, configurable: true };
  return Object.defineProperties({}, descriptors) as TableRowModel<TRow>;
}

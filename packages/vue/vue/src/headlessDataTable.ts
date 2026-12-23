/**
 * The headless table a host composes by hand.
 *
 * A headless table has no `features`: the options it is given are what it
 * composes. So the layout options apply as given, through the same
 * `useColumnLayout` a layout feature mounts for a kit's table.
 */
import {
  type ComputedRef,
  type MaybeRefOrGetter,
  shallowRef,
  toValue,
} from "vue";

import { type ColumnLayout, useColumnLayout } from "./columns/columnLayout";
import {
  useDataTable as useDataTableBase,
  type UseDataTableOptions,
  type UseDataTableResult,
} from "./useDataTable";

/**
 * Destructurable readonly projections and stable actions, with no rendered
 * UI. `columnLayout` and `defaultColumnLayout` apply their hidden columns,
 * order, pins, widths and names.
 *
 * @public
 */
export function useDataTable<TRow>(
  input: MaybeRefOrGetter<Omit<UseDataTableOptions<TRow>, "liveColumnLayout">>
): UseDataTableResult<TRow> {
  // The layout reads the table's resolved columns, so it is created after
  // the table and handed to it through this holder.
  const layout = shallowRef<ComputedRef<ColumnLayout<TRow>>>();
  const liveColumnLayout = (): ColumnLayout<TRow> | undefined =>
    layout.value?.value;
  const table = useDataTableBase<TRow>(() => ({
    ...toValue(input),
    liveColumnLayout,
  }));
  layout.value = useColumnLayout<TRow>(() => {
    const options = toValue(input);
    return {
      ...options,
      columns: table.allColumns.value,
      columnGroups: table.columnGroups.value,
      collapsibleColumnGroups:
        toValue(options.collapsibleColumnGroups) === true,
    };
  });
  return table;
}

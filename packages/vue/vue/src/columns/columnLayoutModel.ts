/**
 * The live column layout a layout feature brings to a Vue table.
 *
 * A layout feature carries {@link mountColumnLayout} in its patch, and the
 * table mounts it once while any of them is composed. A table that composes
 * none never reaches the layout controller.
 */
import type { CoreFeature } from "@adapttable/core/binding";
import type { FeatureMountContext, StaticTableFeature } from "@adapttable/vue";
import { toValue } from "vue";

import { columnLayoutModelKey } from "../layout/modelChannels";
import { useColumnLayout } from "./columnLayout";

/**
 * Keep the table's column layout in its store and publish it to the table:
 * the hidden columns, order, pins, widths and names of `columnLayout` or
 * `defaultColumnLayout`, and every change a control makes to them.
 */
export function mountColumnLayout<TRow>(
  context: FeatureMountContext<TRow>
): void {
  const { table } = context;
  context.state.set(
    columnLayoutModelKey<TRow>(),
    useColumnLayout<TRow>(() => ({
      ...context.options.value,
      columns: table.allColumns.value,
      columnGroups: table.columnGroups.value,
      collapsibleColumnGroups:
        toValue(context.options.value.collapsibleColumnGroups) === true,
    }))
  );
}

/**
 * The option a layout feature sets beside its own: what applies the table's
 * column layout. Every layout feature sets the same value, so the layout is
 * mounted once however many of them a table composes.
 */
export const COLUMN_LAYOUT_OPTION = {
  columnLayoutModel: mountColumnLayout,
} as const;

/**
 * A row-free layout feature: `base`, bringing what applies the table's
 * column layout.
 *
 * @param base - The feature's neutral half.
 * @returns The feature.
 */
export function layoutFeature(base: CoreFeature): StaticTableFeature {
  return {
    ...base,
    apply: (input) => ({ ...base.apply?.(input), ...COLUMN_LAYOUT_OPTION }),
  };
}

import {
  type FeatureSlotKey,
  featureSlotKey,
  type FeatureStateKey,
  featureStateKey,
} from "@adapttable/core/binding";

import type { RowPartInput } from "../layout/modelChannels";
import type { TableRowModel } from "../layout/tableModels";
import type { GroupingPanelProps } from "./groupingPanel";
import type { RowReorderControlProps, VueRowReorderModel } from "./rowReorder";
import type { BodyWindowModel } from "./virtualize";
/**
 * Where the reorder model is read. A feature publishes it through
 * `rowReorderModelKey`, which brings what draws the rows with it.
 */
export function rowReorderStateKey<TRow>(): FeatureStateKey<
  VueRowReorderModel<TRow>
> {
  return featureStateKey("vue-row-reorder-model");
}
/** How rows draw while they can be reordered. */
export interface RowReordering<TRow> {
  /** `row`, drawn for the row model `source`, with its marks and its handle. */
  readonly decorate: (
    source: TableRowModel<TRow>,
    row: TableRowModel<TRow>
  ) => TableRowModel<TRow>;
}
export function rowReorderingKey<TRow>(): FeatureStateKey<
  (input: RowPartInput<TRow>) => RowReordering<TRow>
> {
  return featureStateKey("vue-row-reordering");
}
export function rowReorderControlKey<TRow>(): FeatureSlotKey<
  RowReorderControlProps<TRow>
> {
  return featureSlotKey("vue-row-reorder-control", { single: true });
}
export function bodyWindowModelKey<TRow>(): FeatureStateKey<
  BodyWindowModel<TRow>
> {
  return featureStateKey("vue-body-window-model");
}
export function groupingPanelModelKey<TRow>(): FeatureStateKey<
  GroupingPanelProps<TRow>
> {
  return featureStateKey("vue-grouping-panel-model");
}
export function groupingPanelControlKey<TRow>(): FeatureSlotKey<
  GroupingPanelProps<TRow>
> {
  return featureSlotKey("vue-grouping-panel-control", { single: true });
}

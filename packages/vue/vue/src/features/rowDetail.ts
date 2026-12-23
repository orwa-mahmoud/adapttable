import type { RowDetailOptions } from "@adapttable/core";
import { coreNestedTable, coreRowDetail } from "@adapttable/core/binding";
import type {
  FeatureMountContext,
  NoCall,
  RowTypedFeature,
  TableFeature,
} from "@adapttable/vue";
import { computed, toValue, type VNodeChild, watchEffect } from "vue";

import { rowDetailModelKey } from "../hierarchy/models";
import { projectHeadlessRows } from "../rows/headlessRowsModel";
import {
  type RowExpansionOptions,
  useRowExpansion,
} from "../rows/rowExpansion";
import { nestedTableDetail, type NestedTableFor } from "../tree/nestedTable";
interface DetailPatch<TRow> extends Omit<RowExpansionOptions, "enabled"> {
  readonly renderRowDetail?: (row: TRow) => VNodeChild;
  readonly nestedTable?: NestedTableFor<TRow>;
}
function useRowDetail<TRow>(context: FeatureMountContext<TRow>): void {
  const options = computed(() => context.options.value as DetailPatch<TRow>);
  const expansion = useRowExpansion(() => ({
    ...options.value,
    enabled: context.active,
  }));
  watchEffect(
    () => {
      const render = nestedTableDetail({
        ...options.value,
        parent: {
          density:
            context.density?.value ?? toValue(context.options.value.density),
          labels: context.table.labels.value,
        },
      });
      context.state.set(
        rowDetailModelKey<TRow>(),
        render ? { expansion: expansion.value, render } : undefined
      );
    },
    { flush: "sync" }
  );
}
/**
 * What Vue's `rowDetail` and `nestedTable` take: core's options and the row
 * expansion's controlled state.
 *
 * @public
 */
export type RowDetailFeatureOptions = RowDetailOptions &
  Omit<RowExpansionOptions, "defaultExpandedRowIds" | "enabled">;
/** The row is the table's own when the feature is written inside it. @public */
export function rowDetail<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/** Render a host-owned panel under stable row ids. @public */
export function rowDetail<TRow>(
  render: (row: TRow) => VNodeChild,
  options?: RowDetailFeatureOptions
): TableFeature<TRow>;
export function rowDetail<TRow>(
  render: (row: TRow) => VNodeChild,
  options: RowDetailFeatureOptions = {}
): TableFeature<TRow> {
  const { defaultExpandedRowIds, ...expansion } = options;
  const base = coreRowDetail<TRow>(render, { defaultExpandedRowIds });
  return {
    id: base.id,
    labels: base.labels,
    apply: (input) => ({
      ...base.apply?.(input),
      ...expansion,
      bodyModel: projectHeadlessRows,
    }),
    mount: useRowDetail,
  };
}
/** The row is the table's own when the feature is written inside it. @public */
export function nestedTable<TRow>(...form: NoCall): RowTypedFeature<TRow>;
/** The child table stays in the host's kit and retains its own row type. @public */
export function nestedTable<TRow>(
  nested: NestedTableFor<TRow>,
  options?: RowDetailFeatureOptions
): TableFeature<TRow>;
export function nestedTable<TRow>(
  nested: NestedTableFor<TRow>,
  options: RowDetailFeatureOptions = {}
): TableFeature<TRow> {
  const { defaultExpandedRowIds, ...expansion } = options;
  const base = coreNestedTable<TRow>(nested, { defaultExpandedRowIds });
  return {
    id: base.id,
    labels: base.labels,
    apply: (input) => ({
      ...base.apply?.(input),
      ...expansion,
      bodyModel: projectHeadlessRows,
    }),
    mount: useRowDetail,
  };
}
export type { TableRowDetail } from "../hierarchy/models";
export type { RowExpansionOptions } from "../rows/rowExpansion";
export { useRowExpansion } from "../rows/rowExpansion";
export type { NestedTable, NestedTableFor } from "../tree/nestedTable";
export { nestedTableDetail } from "../tree/nestedTable";

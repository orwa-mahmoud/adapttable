/** Grouping uses core's capability, aggregation and flattened-entry pipelines. */
import {
  type ExtraRow,
  type GroupNode,
  type GroupSort,
  type QueryGroupRow,
} from "@adapttable/core";
import {
  coreGrouping,
  devWarn,
  groupFunctionsAnew,
  groupingIgnoredWarning,
  groupingProjectionBundle,
  groupingSourceOf,
  projectGrouping,
  rememberedGroupTotals,
} from "@adapttable/core/binding";
import { createTableEngine } from "@adapttable/core/engine";
import { parseGroupBy } from "@adapttable/core/grouping";
import type {
  FeatureMountContext,
  NoCall,
  RowTypedFeature,
  StaticTableFeature,
  TableFeature,
} from "@adapttable/vue";
import {
  computed,
  type MaybeRefOrGetter,
  onScopeDispose,
  toValue,
  watch,
  watchEffect,
} from "vue";

import {
  type GroupCollapseOptions,
  useGroupCollapse,
} from "../grouping/groupCollapse";
import { useGroupPaging } from "../grouping/groupPaging";
import { groupingModelKey, type TableGrouping } from "../hierarchy/models";
import { projectHeadlessRows } from "../rows/headlessRowsModel";
import { withFrontendRowModel } from "../source/rowModel";
import { useFeatureNotice } from "./featureNotices";
export interface GroupingExtras<TRow = unknown> extends Omit<
  GroupCollapseOptions,
  "enabled"
> {
  readonly onGroupByChange?: (keys: readonly string[]) => void;
  readonly groupFooters?: boolean;
  readonly groupPageSize?: number;
  readonly groupRowPageSize?: number;
  readonly groupFilter?: (group: GroupNode<TRow>) => boolean;
  readonly groupSort?: GroupSort<TRow>;
  readonly groupAggregates?: (rows: readonly TRow[]) => unknown;
  readonly onGroupLoadMore?: (groupKey: string) => void;
}
interface GroupingPatch<TRow> extends GroupingExtras<TRow> {
  readonly groupBy?: MaybeRefOrGetter<string | readonly string[]>;
  readonly extraRows?: readonly ExtraRow[];
}
/** Every row a server put inside its groups, the closed ones included. */
function rowsInGroups<TRow>(
  groups: readonly QueryGroupRow<TRow>[]
): readonly TRow[] {
  return groups.flatMap((group) =>
    group.groups?.length ? rowsInGroups(group.groups) : (group.rows ?? [])
  );
}
function useGrouping<TRow>(context: FeatureMountContext<TRow>): void {
  let disposed = false;
  onScopeDispose(() => {
    disposed = true;
  });
  const options = computed(() => context.options.value as GroupingPatch<TRow>);
  const keys = computed(() =>
    parseGroupBy(toValue(options.value.groupBy) ?? context.source.value.groupBy)
  );
  const collapse = useGroupCollapse(() => ({
    ...options.value,
    enabled: context.active,
  }));
  const paging = useGroupPaging(context.active);
  const groupAggregates = computed(() => options.value.groupAggregates);
  const groupTotals = computed(
    () =>
      groupAggregates.value &&
      rememberedGroupTotals(groupAggregates.value, (read) => {
        const totals = computed(read);
        return () => totals.value;
      })
  );
  const projected = computed(() => {
    const value = options.value;
    return projectGrouping({
      groupByKeys: keys.value,
      source: groupingSourceOf(context.source.value),
      columns: context.table.allColumns.value,
      locale: toValue(context.options.value.locale),
      getRowId: context.table.rowKey,
      collapsedGroupIds: collapse.value.collapsedGroupIds,
      ...groupFunctionsAnew({
        groupAggregates: groupTotals.value,
        groupSort: value.groupSort,
        groupFilter: value.groupFilter,
      }),
      groupFooters: value.groupFooters,
      groupPageSize: value.groupPageSize,
      groupRowPageSize: value.groupRowPageSize,
      paging: paging.value.paging,
      extraRows: value.extraRows,
    });
  });
  watch(
    () => groupingIgnoredWarning(keys.value, context.source.value),
    (warning) => {
      if (warning) devWarn(warning);
    },
    { immediate: true }
  );
  useFeatureNotice(
    context,
    "grouping-unavailable",
    "off",
    () =>
      groupingIgnoredWarning(keys.value, context.source.value) !== undefined &&
      context.table.labels.value.noticeGroupingUnavailable
  );
  const servedRows = computed(() => {
    const { groups } = context.source.value;
    return groups && rowsInGroups(groups);
  });
  const model = computed((): TableGrouping<TRow> | undefined => {
    const bundle = groupingProjectionBundle({
      groupBy: keys.value,
      projection: projected.value,
      collapsed: collapse.value,
      setGroupBy: (key) => {
        const keys = parseGroupBy(key);
        context.source.value.setGroupBy(keys);
        options.value.onGroupByChange?.(keys);
      },
      paging: paging.value,
      groupPageSize: options.value.groupPageSize,
      groupRowPageSize: options.value.groupRowPageSize,
      onGroupLoadMore: options.value.onGroupLoadMore,
      whenActive: () => !disposed && context.active.value,
    });
    return bundle && { ...bundle, servedRows: servedRows.value };
  });
  watchEffect(() => context.state.set(groupingModelKey<TRow>(), model.value), {
    flush: "sync",
  });
}
/** @public */
export { useGrouping as mountGrouping };
/** Row-free options compose into tables without an explicit row annotation. @public */
export type StaticGroupingExtras = Omit<
  GroupingExtras<unknown>,
  "groupSort" | "groupAggregates" | "groupFilter"
>;
/** Compose collapsible groups. Server sources must explicitly support grouping. @public */
export function grouping(
  groupBy: MaybeRefOrGetter<string | readonly string[]>,
  extras?: StaticGroupingExtras
): StaticTableFeature;
/** The row is the table's own when the feature is written inside it. @public */
export function grouping<TRow>(...form: NoCall): RowTypedFeature<TRow>;
export function grouping<TRow>(
  groupBy: MaybeRefOrGetter<string | readonly string[]>,
  extras?: GroupingExtras<TRow>
): TableFeature<TRow>;
export function grouping<TRow>(
  groupBy: MaybeRefOrGetter<string | readonly string[]>,
  extras: GroupingExtras<TRow> = {}
): TableFeature<TRow> {
  const base = coreGrouping<TRow>([], extras);
  return withFrontendRowModel(
    {
      id: base.id,
      labels: base.labels,
      apply: (input) => ({
        ...base.apply?.(input),
        groupBy,
        bodyModel: projectHeadlessRows,
      }),
      mount: useGrouping,
    },
    createTableEngine
  );
}
export type { GroupCollapseOptions } from "../grouping/groupCollapse";
export { useGroupCollapse } from "../grouping/groupCollapse";
export { useGroupPaging } from "../grouping/groupPaging";
export type { TableGrouping } from "../hierarchy/models";
export {
  useGroupCollapseUrlState,
  type UseGroupCollapseUrlStateOptions,
  type UseGroupCollapseUrlStateResult,
} from "../url/useGroupCollapseUrlState";
export type { GroupNode, GroupSort } from "@adapttable/core";

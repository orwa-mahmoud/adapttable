import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  GROUPED_LAYOUT,
  groupHeaders,
  type GroupingImplementation,
  groupingModel,
  injectGroupCollapse,
  injectGroupPaging,
  SURFACE_GROUPING,
  SURFACE_HANDLES,
  SURFACE_OCCUPIED,
} from "@adapttable/angular";
import {
  coreGrouping,
  groupFunctionsAnew,
  groupingIgnoredWarning,
  groupingProjectionBundle,
  groupingSourceOf,
  projectedGroupingSource,
  projectGrouping,
  rememberedGroupTotals,
} from "@adapttable/core/binding";
import { createTableEngine } from "@adapttable/core/engine";

import { withFeatureCode } from "../featureCode";
import { withFrontendRowModel } from "../source/rowModel";
import { withFeatureNotices } from "./featureNotices";
import { type GroupingExtras } from "./groupingExtras";

export type { GroupingExtras } from "./groupingExtras";

/** The grouped model's code. */
const GROUPING_IMPLEMENTATION: GroupingImplementation = {
  collapse: injectGroupCollapse,
  paging: injectGroupPaging,
  sourceOf: groupingSourceOf,
  ignoredWarning: groupingIgnoredWarning,
  totals: rememberedGroupTotals,
  anew: groupFunctionsAnew,
  project: projectGrouping,
  bundle: groupingProjectionBundle,
};

/**
 * A feature that groups the rows: {@link grouping}, and `groupingPanel()`,
 * which groups too.
 */
export function withGrouping<
  TFeature extends Pick<AdaptTableFeature, "id" | "implementations">,
>(feature: TFeature): TFeature {
  return withFeatureCode(
    withFeatureCode(
      withFeatureCode(
        withFeatureCode(
          withFrontendRowModel(withFeatureNotices(feature), createTableEngine),
          FEATURE_IMPLEMENTATIONS.grouping,
          GROUPING_IMPLEMENTATION
        ),
        FEATURE_IMPLEMENTATIONS.groupingModel,
        groupingModel
      ),
      FEATURE_IMPLEMENTATIONS.groupedLayout,
      GROUPED_LAYOUT
    ),
    FEATURE_IMPLEMENTATIONS.groupHeaders,
    groupHeaders
  );
}

/**
 * Group rows under collapsible headers.
 *
 * ```ts
 * import { grouping } from "@adapttable/angular-unstyled/grouping";
 *
 * features: [grouping("team", { groupAggregates: (rows) => ({ points: sum(rows) }) })]
 * ```
 *
 * @param groupBy - The grouping keys, outermost first.
 * @param extras - See {@link GroupingExtras}.
 * @returns The feature.
 *
 * @public
 */
export function grouping<TRow = unknown>(
  groupBy: string | readonly string[],
  extras: GroupingExtras<TRow> = {}
): AdaptTableFeature {
  const extraValues: readonly unknown[] = Object.values(extras);
  return {
    ...withGrouping(coreGrouping<TRow>(groupBy, extras) as AdaptTableFeature),
    // The grouped model is built from these: other keys or extras replace
    // it, the same ones declared again keep it.
    dependencies: [String(groupBy), ...extraValues],
    mount(context) {
      const occupied = context.state.get(SURFACE_OCCUPIED)();
      if (occupied?.grouping) return;
      const handles = context.injector.get(SURFACE_HANDLES, null);
      if (!handles) return;
      handles.installProjector((source, model) =>
        projectedGroupingSource(source, { model })
      );
      const grouping = handles.createGrouping(context.injector);
      if (grouping === undefined) return;
      handles.publishGrouping(grouping);
      context.state.set(SURFACE_GROUPING, grouping);
      return () => {
        handles.publishGrouping(undefined);
        context.state.set(SURFACE_GROUPING, undefined);
      };
    },
  };
}

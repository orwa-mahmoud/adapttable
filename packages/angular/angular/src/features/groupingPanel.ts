/**
 * The interactive grouping panel feature for Angular.
 */
import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  type GroupingPanelImplementation,
  withFeatureImplementation,
} from "@adapttable/angular";
import {
  coreGroupingPanel,
  createGroupingPanelController,
  groupingPanelAggregations,
  groupingPanelState,
} from "@adapttable/core/binding";

import { withFeatureModel } from "../featureModels";
import { groupingPanelOver } from "../grouping/groupingPanelModel";
import { type GroupingExtras, withGrouping } from "./grouping";

/**
 * Extras the grouping panel accepts: every {@link GroupingExtras} option.
 *
 * @public
 */
export type GroupingPanelExtras<TRow = unknown> = GroupingExtras<TRow>;

/**
 * A grouping-panel feature that also carries the seed keys and extras the
 * controller reads once.
 */
interface GroupingPanelFeature<TRow = unknown> extends AdaptTableFeature {
  readonly initialGroupBy?: string | readonly string[];
  readonly extras?: GroupingPanelExtras<TRow>;
}

/** The grouping strip's code, filed by {@link groupingPanel}. */
const GROUPING_PANEL_IMPLEMENTATION: GroupingPanelImplementation = {
  controller: createGroupingPanelController,
  state: groupingPanelState,
  aggregations: groupingPanelAggregations,
};

/**
 * Interactive row grouping: the panel owns the group-by state and groups the
 * rows as `grouping()` does, and a kit fills `GROUPING_PANEL` with its
 * own strip.
 *
 * The binding ships only the feature's configuration. The unstyled kit (or
 * any other kit) extends this with `slotRender(GROUPING_PANEL, …)`.
 *
 * @param groupBy - Initial grouping keys; the URL keeps whatever it already has.
 * @param extras - See {@link GroupingExtras}.
 * @returns The feature.
 *
 * @public
 */
export function groupingPanel<TRow = unknown>(
  groupBy?: string | readonly string[],
  extras: GroupingPanelExtras<TRow> = {}
): AdaptTableFeature {
  return withFeatureModel(
    withFeatureImplementation(
      withGrouping({
        ...coreGroupingPanel<TRow>(groupBy, extras),
        initialGroupBy: groupBy,
        extras,
      }),
      FEATURE_IMPLEMENTATIONS.groupingPanel,
      GROUPING_PANEL_IMPLEMENTATION
    ),
    "groupingPanelModel",
    groupingPanelOver
  );
}

export type { GroupingPanelFeature };

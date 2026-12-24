import type { FeatureStateKey } from "@adapttable/core/binding";

import { withFeatureCode } from "./featureCode";
import { FEATURE_IMPLEMENTATIONS } from "./featureImplementations";
import { groupingModel } from "./grouping/groupingModel";
import { groupingPanelModel } from "./grouping/groupingPanelModel";
import { rowPinningModel } from "./rows/rowPinningModel";
import { rowReorderModel } from "./rows/rowReorderModel";
import { treeModel } from "./tree/treeModel";

/** What runs an implementation over the table, by the implementation's key. */
function modelFor(
  id: string
): readonly [key: FeatureStateKey<unknown>, model: unknown] | undefined {
  const keys = FEATURE_IMPLEMENTATIONS;
  switch (id) {
    case keys.tree.id:
      return [keys.treeModel, treeModel];
    case keys.grouping.id:
      return [keys.groupingModel, groupingModel];
    case keys.groupingPanel.id:
      return [keys.groupingPanelModel, groupingPanelModel];
    case keys.rowReorder.id:
      return [keys.rowReorderModel, rowReorderModel];
    case keys.rowPinning.id:
      return [keys.rowPinningModel, rowPinningModel];
    default:
      return undefined;
  }
}

/**
 * A feature that brings `implementation` for `key`. An implementation of a
 * tree, grouping, the grouping panel, row reorder or row pinning also gets
 * what runs it over the table, unless the feature already carries that.
 *
 * @param feature - The feature to extend.
 * @param key - The implementation's key.
 * @param implementation - The code the table runs for this feature.
 * @returns The feature with the implementation filed under the key.
 *
 * @public
 */
export function withFeatureImplementation<
  TFeature extends {
    readonly id?: string;
    readonly implementations?: Readonly<Record<string, unknown>>;
  },
  T,
>(feature: TFeature, key: FeatureStateKey<T>, implementation: T): TFeature {
  const filed = withFeatureCode(feature, key, implementation);
  const model = modelFor(key.id);
  if (!model || filed.implementations?.[model[0].id] !== undefined)
    return filed;
  return withFeatureCode(filed, ...model);
}

import type { FeatureStateKey } from "@adapttable/core/binding";

import { EDIT_HISTORY_WIRING } from "./editing/editHistoryWiring";
import { withFeatureCode } from "./featureCode";
import { FEATURE_IMPLEMENTATIONS } from "./featureImplementations";
import { FIND_WIRING } from "./find/findWiring";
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

/** Find or edit history of the host's own, with what joins it to a table. */
function wired(id: string, implementation: unknown): unknown {
  const keys = FEATURE_IMPLEMENTATIONS;
  const wiring =
    (id === keys.findInTable.id && FIND_WIRING) ||
    (id === keys.editHistory.id && EDIT_HISTORY_WIRING);
  return wiring && typeof implementation === "object"
    ? { wiring, ...implementation }
    : implementation;
}

/**
 * A feature that brings `implementation` for `key`. An implementation of a
 * tree, grouping, the grouping panel, row reorder, row pinning, find in table
 * or edit history also gets what runs it over the table, unless the feature
 * already carries that.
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
  const filed = withFeatureCode<TFeature, unknown>(
    feature,
    key,
    wired(key.id, implementation)
  );
  const model = modelFor(key.id);
  if (!model || filed.implementations?.[model[0].id] !== undefined)
    return filed;
  return withFeatureCode(filed, ...model);
}

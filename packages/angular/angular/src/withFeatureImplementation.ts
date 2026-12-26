import type { FeatureStateKey } from "@adapttable/core/binding";

import { EDIT_HISTORY_WIRING } from "./editing/editHistoryWiring";
import { EDITING_VIEW_CODE } from "./editing/editingView";
import { tableExport } from "./export/tableExport";
import { withFeatureCode } from "./featureCode";
import { FEATURE_IMPLEMENTATIONS } from "./featureImplementations";
import { FIND_WIRING } from "./find/findWiring";
import { GROUPED_LAYOUT } from "./grouping/groupedLayout";
import { groupHeaders } from "./grouping/groupHeaders";
import { groupingModel } from "./grouping/groupingModel";
import { groupingPanelModel } from "./grouping/groupingPanelModel";
import { FEATURE_NOTICES } from "./layout/featureNotices";
import { rowPinningModel } from "./rows/rowPinningModel";
import { rowReorderModel } from "./rows/rowReorderModel";
import { treeModel } from "./tree/treeModel";

/** What says that a feature cannot run on the table it is composed on. */
function notices() {
  return [FEATURE_IMPLEMENTATIONS.featureNotices, FEATURE_NOTICES] as const;
}

/**
 * What runs an implementation over the table and draws it, by the
 * implementation's key.
 */
function modelsFor(
  id: string
): readonly (readonly [key: FeatureStateKey<unknown>, model: unknown])[] {
  const keys = FEATURE_IMPLEMENTATIONS;
  switch (id) {
    case keys.tree.id:
      return [[keys.treeModel, treeModel]];
    case keys.virtualize.id:
      return [notices()];
    case keys.grouping.id:
      return [
        [keys.groupingModel, groupingModel],
        [keys.groupedLayout, GROUPED_LAYOUT],
        [keys.groupHeaders, groupHeaders],
        notices(),
      ];
    case keys.groupingPanel.id:
      return [[keys.groupingPanelModel, groupingPanelModel]];
    case keys.rowReorder.id:
      return [[keys.rowReorderModel, rowReorderModel]];
    case keys.rowPinning.id:
      return [[keys.rowPinningModel, rowPinningModel], notices()];
    case keys.editing.id:
      return [[keys.editingView, EDITING_VIEW_CODE], notices()];
    case keys.exportCsv.id:
      return [[keys.tableExport, tableExport], notices()];
    default:
      return [];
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
 * tree, grouping, the grouping panel, row reorder, row pinning, editing, the
 * export, find in table or edit history also gets what runs it over the table,
 * unless the feature already carries that.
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
  let filed = withFeatureCode<TFeature, unknown>(
    feature,
    key,
    wired(key.id, implementation)
  );
  for (const [modelKey, model] of modelsFor(key.id)) {
    if (filed.implementations?.[modelKey.id] === undefined)
      filed = withFeatureCode(filed, modelKey, model);
  }
  return filed;
}

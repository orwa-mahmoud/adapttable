/**
 * The functions that build a composed feature's state for the table.
 *
 * A feature files its function and the table calls the filed one, so the
 * function ships with the feature. Both sides go through this file, which
 * types each key by the function it holds and imports none of them.
 */
import {
  type AdaptTableFeature,
  FEATURE_IMPLEMENTATIONS,
  featureImplementation,
  withFeatureImplementation,
} from "@adapttable/angular";
import type { FeatureStateKey } from "@adapttable/core/binding";

import type { filtersViewFor } from "./filters/filtersModel";
import type { groupingOver } from "./grouping/groupingModel";
import type { groupingPanelOver } from "./grouping/groupingPanelModel";
import type { rowPinningOver } from "./rows/rowPinningModel";
import type { rowReorderOver } from "./rows/rowReorderModel";
import type { rowDetailOver } from "./tree/rowDetailModel";
import type { treeOver } from "./tree/treeModel";

/** Each feature's function, by its key in `FEATURE_IMPLEMENTATIONS`. */
interface FeatureModels {
  readonly filtersView: typeof filtersViewFor;
  readonly groupingModel: typeof groupingOver;
  readonly groupingPanelModel: typeof groupingPanelOver;
  readonly rowDetailModel: typeof rowDetailOver;
  readonly rowPinningModel: typeof rowPinningOver;
  readonly rowReorderModel: typeof rowReorderOver;
  readonly treeModel: typeof treeOver;
}

type ModelName = keyof FeatureModels;
type BuildsState = (...inputs: never[]) => unknown;
type ModelKey = FeatureStateKey<BuildsState>;

/** A feature that brings the function building its state. */
export function withFeatureModel<
  TFeature extends Pick<AdaptTableFeature, "id" | "implementations">,
  TName extends ModelName,
>(feature: TFeature, name: TName, build: FeatureModels[TName]): TFeature {
  const key: ModelKey = FEATURE_IMPLEMENTATIONS[name];
  return withFeatureImplementation<TFeature, BuildsState>(feature, key, build);
}

/** The function the composed features bring, or `undefined` when none does. */
export function featureModel<TName extends ModelName>(
  features: readonly AdaptTableFeature[],
  name: TName
): FeatureModels[TName] | undefined {
  const key: ModelKey = FEATURE_IMPLEMENTATIONS[name];
  return featureImplementation(features, key) as
    FeatureModels[TName] | undefined;
}

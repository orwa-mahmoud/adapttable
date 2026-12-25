/** How a feature that a table can refuse, or a status strip, brings the notices. */
import { FEATURE_IMPLEMENTATIONS, FEATURE_NOTICES } from "@adapttable/angular";

import { type CodeCarrier, withFeatureCode } from "../featureCode";

/** The feature with the code that says which features cannot run. */
export function withFeatureNotices<TFeature extends CodeCarrier>(
  feature: TFeature
): TFeature {
  return withFeatureCode(
    feature,
    FEATURE_IMPLEMENTATIONS.featureNotices,
    FEATURE_NOTICES
  );
}

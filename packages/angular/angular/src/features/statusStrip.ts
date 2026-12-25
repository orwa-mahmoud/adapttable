/** How a feature that fills the status strip brings its figures and notices. */
import { FEATURE_IMPLEMENTATIONS, statusStrip } from "@adapttable/angular";

import { type CodeCarrier, withFeatureCode } from "../featureCode";
import { withFeatureNotices } from "./featureNotices";

/** The feature with the code the strip reads its props from. */
export function withStatusStrip<TFeature extends CodeCarrier>(
  feature: TFeature
): TFeature {
  return withFeatureCode(
    withFeatureNotices(feature),
    FEATURE_IMPLEMENTATIONS.statusStrip,
    statusStrip
  );
}

/** `cards()` for tests that read the phone layout and draw none of it. */
import type { ReactNode } from "react";

import { createAdapterCardsFeature } from "../adapterFeatures/cards";
import { useTableFeatures } from "../features/featureHost";
import { FeatureProviders } from "../features/providers";

export const testCards = createAdapterCardsFeature({
  Cards: () => null,
  SortChoice: () => null,
});

const FEATURES = [testCards()];

/** Mounts a hook under a table that composes `cards()`. */
export function WithCards({
  children,
}: Readonly<{ children: ReactNode }>): ReactNode {
  const props = useTableFeatures({ features: FEATURES });
  return <FeatureProviders props={props}>{children}</FeatureProviders>;
}

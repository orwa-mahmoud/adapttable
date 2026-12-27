/**
 * TableDensity chooser — `@adapttable/<kit>/density`.
 *
 * The provider owns the chooser's uncontrolled value and keeps it in the
 * address, beside the table's sort and filters. A table that never imports
 * this feature never mounts or bundles that state.
 */

import { coreDensityChooser } from "@adapttable/core/binding";
import { type ReactNode, useMemo } from "react";

import { useDensityUrlState } from "../url/useDensityUrlState";
import { DENSITY_STATE } from "./densityStateKey";
import { type FeatureProviderProps, FeatureStateScope } from "./providers";
import type { StaticTableFeature } from "./tableFeature";

function DensityProvider({
  children,
  table,
}: Readonly<FeatureProviderProps>): ReactNode {
  const { urlAdapter, urlSync, urlKey, defaultDensity } = table;
  const { density, onDensityChange: setDensity } = useDensityUrlState({
    urlAdapter,
    urlSync,
    urlKey,
    defaultDensity,
  });
  const state = useMemo(() => ({ density, setDensity }), [density, setDensity]);
  return (
    <FeatureStateScope stateKey={DENSITY_STATE} value={state}>
      {children}
    </FeatureStateScope>
  );
}

/**
 * Add a control that switches row density.
 *
 * Without a controlled `density` prop, the feature owns the choice, starts at
 * `defaultDensity` and keeps it in the address, so a reload, a shared link and
 * a saved view bring it back. `onDensityChange` observes requests in either
 * mode.
 *
 * @public
 */
export function densityChooser(): StaticTableFeature {
  return {
    ...coreDensityChooser(),
    provider: { Provider: DensityProvider },
  };
}

/**
 * The public {@link virtualize} factory, one module away from the features
 * entry.
 *
 * A pure re-export is folded into the features entry, and that entry then
 * imports the window chunk. A consumer that imports any other factory from
 * the entry, while the shell also loads that chunk on demand, keeps the
 * chunk in the first load. Calling through this function leaves a module the
 * entry can drop when the factory goes unused.
 */
"use no memo";

import type { StaticTableFeature } from "./tableFeature";
import {
  virtualize as createWindow,
  type VirtualizeOptions,
} from "./virtualize";

export type { VirtualizeOptions };

/**
 * Render only the rows in view.
 *
 * ```tsx
 * import { virtualize } from "@adapttable/mui/virtualize";
 *
 * <DataTable features={[virtualize()]} paginationMode="infinite" … />
 * ```
 *
 * @param options - Master switch or the windowing knobs.
 * @returns The feature.
 *
 * @public
 */
export function virtualize(
  options: VirtualizeOptions = true
): StaticTableFeature {
  return createWindow(options);
}

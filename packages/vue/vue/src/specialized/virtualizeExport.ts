// The public virtualize factory, one module away from the features entry.
//
// A pure re-export is folded into the features entry, and that entry then
// imports the window chunk. A consumer that imports any other factory from
// the entry, while the shell also loads that chunk on demand, keeps the
// chunk in the first load. Calling through this function leaves a module the
// entry can drop when the factory goes unused.

import type { StaticTableFeature } from "../features/tableFeature";
import {
  virtualize as createWindow,
  type VirtualizeOptions,
} from "./virtualize";

export type { VirtualizeOptions };

export function virtualize(
  options: VirtualizeOptions = true
): StaticTableFeature {
  return createWindow(options);
}

/**
 * The public row-pair measurer, one module away from the adapter entry.
 *
 * A pure re-export is folded into the adapter, and that entry then imports
 * the window chunk. A consumer that imports the shell, while the window also
 * loads that chunk on demand, keeps the chunk in the first load. Calling
 * through this function leaves a module the adapter can drop when the
 * measurer goes unused.
 */
"use no memo";

import {
  type ResizableVirtualizer,
  type RowPairMeasurer,
  useRowPairMeasurer as measurePair,
} from "./measureRowPair";

export type { ResizableVirtualizer, RowPairMeasurer };

/**
 * Measure each row together with its open detail panel.
 *
 * @param virtualizer - The virtualizer to report sizes to.
 * @param enabled - Off when nothing is virtualized or nothing can expand.
 * @returns Ref callbacks for a row and its detail.
 *
 * @public
 */
export function useRowPairMeasurer(
  virtualizer: ResizableVirtualizer | undefined,
  enabled: boolean
): RowPairMeasurer {
  return measurePair(virtualizer, enabled);
}

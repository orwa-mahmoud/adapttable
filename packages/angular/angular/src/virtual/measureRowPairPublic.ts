/**
 * The root's row-pair exports.
 *
 * The entry re-exports this file, not `measureRowPair.ts`. The shell's
 * window chunk reaches the measurer through that implementation file, and a
 * direct re-export from the entry would make that reach a cross-entry edge.
 */
export {
  injectRowPairMeasurer,
  type ResizableVirtualizer,
  type RowPairMeasurer,
  type RowPairMeasurerOptions,
} from "./measureRowPair";

import type { SlotFill } from "./featureKeys";

/** What each slot draws, by slot id. */
export type SlotFillMap<TNode> = ReadonlyMap<
  string,
  readonly SlotFill<TNode>[]
>;

function sameFills(
  kept: readonly SlotFill[] | undefined,
  next: readonly SlotFill[]
): boolean {
  return (
    kept?.length === next.length &&
    kept.every(({ id, render }, index) => {
      const other = next[index];
      return id === other?.id && render === other.render;
    })
  );
}

/**
 * Hands back the previous map while every slot of the next one draws the same
 * thing. Rows read this map, so features written inline
 * (`features={[selection()]}`) would otherwise redraw all of them each time
 * the host renders.
 *
 * @returns A function that takes each new map and returns the one to use.
 */
export function createFillsKeeper<TNode>(): (
  next: SlotFillMap<TNode>
) => SlotFillMap<TNode> {
  let kept: SlotFillMap<TNode> | undefined;
  return (next) => {
    if (
      kept?.size !== next.size ||
      ![...next].every(([slot, fills]) => sameFills(kept?.get(slot), fills))
    ) {
      kept = next;
    }
    return kept ?? next;
  };
}

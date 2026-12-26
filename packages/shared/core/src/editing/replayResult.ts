/**
 * The host's answer to an undo or a redo, for the grid that asked for it.
 *
 * `undo()` answers with a count at once, and the host may still refuse the
 * change later. The history leaves its answer here and the key handler takes
 * it in the same turn, whatever the binding wrapped around `undo`.
 */
let latest: Promise<void> | undefined;

/** Leave the answer of the replay that just started, or clear the last one. */
export function offerReplay(result: Promise<void> | undefined): void {
  latest = result;
}

/** Take the answer; `undefined` when the last replay settled at once. */
export function takeReplay(): Promise<void> | undefined {
  const result = latest;
  latest = undefined;
  return result;
}

import type { CellEdit } from "../focus/cellEdits";
import { isThenable } from "./storePlumbing";

/**
 * Internal channel: capture undo values now, and settle them once the host has
 * answered — kept after success, dropped after a refusal.
 */
export const PREPARE_RECORDING = /* @__PURE__ */ Symbol(
  "prepare edit history recording"
);

type Recorder<TRow> = ((edits: readonly CellEdit<TRow>[]) => void) & {
  [PREPARE_RECORDING]?: (
    edits: readonly CellEdit<TRow>[]
  ) => (kept: boolean) => void;
};

/** Plain host-owned record callbacks retain their existing eager contract. */
export function recordedGesture<TRow>(
  record: Recorder<TRow>,
  edits: readonly CellEdit<TRow>[],
  apply: () => unknown
): unknown {
  const prepare = record[PREPARE_RECORDING];
  if (!prepare) {
    record(edits);
    return apply();
  }
  const settle = prepare(edits);
  let result: unknown;
  try {
    result = apply();
  } catch (error) {
    settle(false);
    throw error;
  }
  if (isThenable(result)) {
    return Promise.resolve(result).then(
      (value) => {
        settle(true);
        return value;
      },
      (error: unknown) => {
        settle(false);
        throw error;
      }
    );
  }
  settle(true);
  return result;
}

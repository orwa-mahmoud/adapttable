/**
 * Where each row id first appears in one row array.
 *
 * @public
 */
export interface RowPositions {
  /** The first row with this id, or `undefined` when no row has it. */
  readonly find: (id: string) => number | undefined;
}

const kept = /* @__PURE__ */ new WeakMap<
  readonly unknown[],
  {
    readonly getRowId: (row: never) => string;
    readonly positions: RowPositions;
  }
>();

/**
 * The positions of `rows` by id, shared by everything that reads the same
 * array with the same id reader. The first lookup scans; a second one reads
 * ids in order and stops at its row, so a few rows near the top never index
 * the whole table. The first of two rows that share an id wins.
 *
 * @public
 */
export function rowPositions<TRow>(
  rows: readonly TRow[],
  getRowId: (row: TRow) => string
): RowPositions {
  const cached = kept.get(rows);
  if (cached?.getRowId === getRowId) return cached.positions;
  const firstAt = new Map<string, number>();
  let read = 0;
  let scanned = false;
  const holds = (at: number, id: string) =>
    at < rows.length && getRowId(rows[at]!) === id;
  const positions: RowPositions = {
    find(id) {
      const known = firstAt.get(id);
      if (known !== undefined) {
        if (holds(known, id)) return known;
        // The host moved rows inside the array, so every position is suspect.
        firstAt.clear();
        read = 0;
        scanned = false;
      }
      if (!scanned) {
        scanned = true;
        const at = rows.findIndex((row) => getRowId(row) === id);
        if (at === -1) return undefined;
        firstAt.set(id, at);
        return at;
      }
      while (read < rows.length) {
        const at = read;
        read += 1;
        const next = getRowId(rows[at]!);
        if (!firstAt.has(next)) firstAt.set(next, at);
        if (next === id) return firstAt.get(id);
      }
      return undefined;
    },
  };
  kept.set(rows, { getRowId, positions });
  return positions;
}

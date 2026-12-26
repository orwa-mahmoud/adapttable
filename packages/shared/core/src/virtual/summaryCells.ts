/**
 * Summary-row cells.
 *
 * An incremental view that already carries aggregates wins. Otherwise the
 * host's builder runs. This module reads the lightweight view accessor and
 * does not import the incremental engine.
 */

import { incrementalViewOf } from "../rows/incrementalView";

/* ── Summary cells ─────────────────────────────────────────────────── */

/**
 * Summary-row cells, computed again when the rows or the host's builder
 * change.
 *
 * An incremental view that already carries aggregates wins. Otherwise the
 * host's builder runs. A builder may read the host's own state, such as a
 * currency, so a new one is run even over the same rows; a host with many
 * rows keeps the function between its renders.
 *
 * @public
 */
export class SummaryCellsCache<TCells> {
  #rows: readonly unknown[] | undefined;
  #builder: unknown;
  #fromView: TCells | undefined;
  #cells: TCells | undefined;

  /**
   * The summary cells for these rows.
   *
   * @param summaryRow - The host's builder, or `undefined` when off.
   * @param rows - The rows the summary describes.
   * @returns The cells, or `undefined` with no builder and no view aggregates.
   */
  read<TRow>(
    summaryRow: ((rows: readonly TRow[]) => TCells) | undefined,
    rows: readonly TRow[]
  ): TCells | undefined {
    const fromView = incrementalViewOf<{
      readonly aggregates?: TCells;
    }>(rows)?.aggregates;
    const builder = fromView === undefined ? summaryRow : undefined;
    if (
      rows === this.#rows &&
      builder === this.#builder &&
      fromView === this.#fromView
    ) {
      return this.#cells;
    }
    this.#rows = rows;
    this.#builder = builder;
    this.#fromView = fromView;
    this.#cells = builder ? builder(rows) : fromView;
    return this.#cells;
  }
}

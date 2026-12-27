/**
 * What the row projection knows about each row it builds, read without the
 * row's attributes or cells.
 *
 * A module of its own: the projection writes the marks, and a table that never
 * loads the projection can still ask for them.
 */

/** What the projection knows about one row. */
export interface ProjectedRowMarks {
  /** The row stays out of the scrolled window: a pinned row or a pinned summary. */
  readonly pinned: boolean;
  /** A cell of the row spans more than one row. */
  readonly spans: boolean;
  /** The row's explicit height (`rowHeight`), if it has one. */
  readonly height: () => number | undefined;
  /** Whether a card's detail is open, read without building the detail. */
  readonly open?: () => boolean;
}

const MARKS = new WeakMap<object, ProjectedRowMarks>();

/**
 * Record what the projection knows about a row it built.
 *
 * @param row - The row model.
 * @param marks - What is known about it.
 */
export function markProjectedRow(row: object, marks: ProjectedRowMarks): void {
  MARKS.set(row, marks);
}

/** Whether this projected row has a cell spanning rows, if the projection knows. */
export function projectedRowSpans(row: object): boolean | undefined {
  return MARKS.get(row)?.spans;
}

/** Whether this projected row is pinned, if the projection knows. */
export function projectedRowPinned(row: object): boolean | undefined {
  return MARKS.get(row)?.pinned;
}

/**
 * Whether this projected card's detail is open, or `undefined` when the
 * projection does not say.
 */
export function projectedRowOpen(row: object): boolean | undefined {
  return MARKS.get(row)?.open?.();
}

/**
 * A projected row's explicit height, `null` when it has none, or `undefined`
 * when the row was not built by the projection.
 */
export function projectedRowHeight(row: object): number | null | undefined {
  const marks = MARKS.get(row);
  return marks === undefined ? undefined : (marks.height() ?? null);
}

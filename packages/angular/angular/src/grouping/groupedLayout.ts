/**
 * How a table lays grouped rows out: the grouped set as the one page it
 * reads, and the body with its group rows. The grouping features bring it, so
 * an ungrouped table never loads it.
 */
import {
  desktopBodySlots,
  projectedGroupingSource,
} from "@adapttable/core/binding";

/**
 * Lays grouped rows out.
 *
 * @public
 */
export interface GroupedLayout {
  /** The source a grouped table reads: every filtered row, as one page. */
  readonly source: typeof projectedGroupingSource;
  /** The body in reading order, group rows included. */
  readonly slots: typeof desktopBodySlots;
}

/**
 * The layout the grouping features file.
 *
 * @public
 */
export const GROUPED_LAYOUT: GroupedLayout = {
  source: projectedGroupingSource,
  slots: desktopBodySlots,
};

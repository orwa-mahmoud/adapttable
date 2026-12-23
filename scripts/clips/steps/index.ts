/**
 * The steps of every feature's clip, by the feature's slug in the showcase
 * matrix. The recorder refuses a feature that has no entry, so a feature
 * added to the matrix is noticed the first time it is recorded.
 */
import { accessibility } from "./accessibility";
import { aggregation } from "./aggregation";
import { ai } from "./ai";
import { columnGroups } from "./column-groups";
import { columns } from "./columns";
import { editing } from "./editing";
import { exportClip } from "./export";
import { filtering } from "./filtering";
import { formulas } from "./formulas";
import { grouping } from "./grouping";
import { mobileCards } from "./mobile-cards";
import { nestedTables } from "./nested-tables";
import { pivot } from "./pivot";
import { realtime } from "./realtime";
import { rowReordering } from "./row-reordering";
import { rowsClip } from "./rows";
import { rtl } from "./rtl";
import { savedViews } from "./saved-views";
import { scale } from "./scale";
import { selection } from "./selection";
import type { ClipStep } from "./step";
import { tree } from "./tree";

export const STEPS: Readonly<Record<string, ClipStep>> = {
  accessibility,
  aggregation,
  ai,
  "column-groups": columnGroups,
  columns,
  editing,
  export: exportClip,
  filtering,
  formulas,
  grouping,
  "mobile-cards": mobileCards,
  "nested-tables": nestedTables,
  pivot,
  realtime,
  "row-reordering": rowReordering,
  rows: rowsClip,
  rtl,
  "saved-views": savedViews,
  scale,
  selection,
  tree,
};

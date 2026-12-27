/**
 * What each clip shows, in words: the caption under it, and what happens in
 * it for a reader who does not see it. Each line is true for every kit,
 * because every kit plays the same steps (`scripts/clips/steps/`).
 */
import { AI_FEATURE, TOUR } from "./plan.mjs";

/**
 * @typedef {object} ClipCaption
 * @property {string} caption What the feature does, as a short phrase.
 * @property {string} action What happens in the clip, for its alt text.
 */

/** @type {Readonly<Record<string, ClipCaption>>} By clip: the tour, or a feature's slug. */
export const CAPTIONS = Object.freeze({
  [TOUR]: {
    caption: "filtering, columns, grouping, editing and selection",
    action:
      "a filter narrows the rows, a column is hidden, a group folds, a cell is edited and rows are selected",
  },
  filtering: {
    caption: "filter the rows, then remove the filter by its chip",
    action:
      "a filter narrows the rows to one person, and removing its chip brings them back",
  },
  columns: {
    caption: "hide a column, show it again, drag another one wider",
    action:
      "the Email column is hidden and shown from the column menu, and the Person column is dragged wider",
  },
  "column-groups": {
    caption: "fold a group of columns and open it again",
    action: "three groups of columns fold one by one, and the first opens",
  },
  selection: {
    caption: "select rows on several pages, then act on all of them",
    action:
      "rows are selected on two pages and archived together from the bulk bar",
  },
  rows: {
    caption: "pin a row to the top and add a new one",
    action:
      "a row is pinned from its menu, stays in place while the table scrolls, and a row is added",
  },
  "row-reordering": {
    caption: "move a row with the keyboard",
    action: "the first row is picked up, moved two places down and dropped",
  },
  editing: {
    caption: "double-click a cell, change it, undo it",
    action:
      "a budget and a name are edited in place, and both edits are undone",
  },
  grouping: {
    caption: "fold the groups and change their order",
    action:
      "a group of rows folds and opens, and the two grouped columns swap places",
  },
  aggregation: {
    caption: "total a column as a sum, an average or a count",
    action:
      "the budget totals change from a sum to an average, then to a count",
  },
  "nested-tables": {
    caption: "open a row to show a table of its own",
    action: "a second row opens its orders, and the first row closes",
  },
  export: {
    caption: "export on the server and follow its progress",
    action:
      "an export starts, and the page shows its progress until it is ready",
  },
  scale: {
    caption: "scroll through 50,000 rows",
    action: "the table scrolls through its rows and jumps to the last ones",
  },
  tree: {
    caption: "open a hierarchy level by level",
    action: "the root and one of its branches open, then the whole tree folds",
  },
  "mobile-cards": {
    caption: "rows become cards on a phone",
    action: "a card is selected, and a search narrows the cards to one person",
  },
  pivot: {
    caption: "add a field to the rows, fold a group, remove the field",
    action:
      "Role is added to the pivot's rows, one of its groups folds, and Role is removed",
  },
  "saved-views": {
    caption: "save a view under a name and come back to it",
    action:
      "a search is saved as a view, cleared, and restored by choosing the view",
  },
  formulas: {
    caption: "add a computed column",
    action:
      "a formula is written and added as a column, and one that divides by zero shows its error",
  },
  rtl: {
    caption: "the whole table mirrors for Arabic",
    action:
      "in Arabic the filters open on the mirrored side, and a column is sorted",
  },
  realtime: {
    caption: "live updates mark the cell that changed",
    action:
      "three updates arrive, the changed cells flash, and the selected row stays selected",
  },
  accessibility: {
    caption: "move through the cells with the arrow keys",
    action:
      "the focus walks the cells while the page lists each screen reader announcement",
  },
  [AI_FEATURE]: {
    caption: "ask the assistant for a view, then approve a change",
    action:
      "the assistant changes the view, proposes an edit, and applies it once it is approved",
  },
});

/**
 * The words of one clip.
 *
 * @param {string} feature A feature slug, or the tour.
 * @returns {ClipCaption}
 */
export function captionOf(feature) {
  const caption = CAPTIONS[feature];
  if (!caption) {
    throw new Error(
      `The clip "${feature}" has no caption: add one to scripts/clips/captions.mjs`
    );
  }
  return caption;
}

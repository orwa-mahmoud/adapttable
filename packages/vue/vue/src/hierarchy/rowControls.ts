/** Native-neutral event wiring and structural metadata shared by every Vue kit. */
import {
  type Direction,
  type TableLabels,
  treeCardStyle,
  type TreeEntry,
  treeIndentStyle,
} from "@adapttable/core";
import { treeRowAria } from "@adapttable/core/binding";

import type { Attrs } from "../attrs";
import type { RowDetailModel, TreeCellModel } from "./models";

/**
 * What a row's place in a hierarchy adds to its element.
 *
 * @param entry - The row's entry in a tree.
 * @param card - Whether it is drawn as a card, which steps in as a whole.
 * @param level - The depth of a card that stands under groups.
 */
export function hierarchyRowAttrs<TRow>(
  entry: TreeEntry<TRow> | undefined,
  card: boolean,
  level = 0
): Attrs {
  if (!entry) return card && level > 0 ? { style: treeCardStyle(level) } : {};
  return {
    ...treeRowAria(entry),
    style: card ? treeCardStyle(entry.level) : undefined,
  };
}
export function hierarchyDetail(
  expanded: boolean,
  toggle: () => void,
  render: RowDetailModel["render"],
  labels: Required<TableLabels>
): RowDetailModel {
  return {
    expanded,
    toggleAttrs: {
      type: "button",
      "aria-expanded": expanded,
      "aria-label": expanded ? labels.collapseRow : labels.expandRow,
      "data-adapttable-part": "expand-button",
      onClick: (event: Event) => {
        event.stopPropagation();
        toggle();
      },
    },
    render,
  };
}
/** The tree column's cell. */
export function hierarchyCell<TRow>(input: {
  readonly entry: TreeEntry<TRow> | undefined;
  readonly toggle: () => void;
  readonly labels: Required<TableLabels>;
  readonly dir: () => Direction;
  readonly card: boolean;
}): TreeCellModel<TRow> | undefined {
  const { entry, toggle, labels, card } = input;
  if (!entry) return undefined;
  const toggleAttrs: Attrs | undefined = entry.hasChildren
    ? {
        type: "button",
        "data-adapttable-part": "tree-toggle",
        "aria-label": entry.expanded ? labels.collapseRow : labels.expandRow,
        "aria-expanded": entry.expanded,
        "aria-busy": entry.loading ? true : undefined,
        "data-loading": entry.loading ? "" : undefined,
        onClick: (event: Event) => {
          event.stopPropagation();
          toggle();
        },
        onKeydown: (event: KeyboardEvent) => {
          const openKey = input.dir() === "rtl" ? "ArrowLeft" : "ArrowRight";
          const closeKey = input.dir() === "rtl" ? "ArrowRight" : "ArrowLeft";
          if (event.key !== openKey && event.key !== closeKey) return;
          event.stopPropagation();
          event.preventDefault();
          if ((event.key === openKey) !== entry.expanded) toggle();
        },
      }
    : undefined;
  return {
    entry,
    attrs: {
      "data-adapttable-part": "tree-cell",
      // A leaf's empty spacer would set the baseline and drop the text below
      // the row; centring keeps every tree row the height of a plain one.
      style: {
        display: "inline-flex",
        alignItems: "center",
        verticalAlign: "middle",
        gap: "4px",
        ...(!card ? treeIndentStyle(entry.level) : {}),
      },
    },
    toggleAttrs,
  };
}

/**
 * What a context menu offers, and for what.
 *
 * A right-click means something different depending on where it lands. On a
 * header it means "do something to this column" — sort it, pin it, hide it.
 * On a cell it means "do something with this data" — copy it, cut it. The
 * menu is the same widget either way, so the difference lives here, in a
 * model that turns a target into a list of entries.
 *
 * The entries are data, not components. That is what lets the same list
 * drive a right-click menu, a keyboard menu opened with Shift+F10, and — in
 * #335 — a command palette, without any of them owning the actions.
 *
 * Nothing here reaches for the clipboard or changes a column itself. Every
 * entry carries an `onSelect` the caller wired, because the table asks and
 * the host does; that rule does not stop being true because the request
 * arrived from a menu.
 */

import type { ColumnMetadata } from "../contracts/columns";
import type { SortLevel } from "../contracts/query";
import { ACTION_LABELS } from "../labelGroups/actionLabels";
import { BASE_LABELS } from "../labelGroups/baseLabels";
import { singleSort } from "../sort/sortLevels";
import type { RowAction, TableLabels } from "../types";

/**
 * Where the menu was opened.
 *
 * @public
 */
export type ContextMenuTarget<TRow> =
  | { kind: "header"; columnKey: string }
  | { kind: "row"; row: TRow; rowId: string }
  | { kind: "cell"; row: TRow; rowId: string; columnKey: string };

/**
 * One entry in a context menu.
 *
 * @public
 */
export interface ContextMenuItem {
  /** Stable identity, and the React key. */
  key: string;
  /** The caption, already localized. */
  label: string;
  /** Greyed and unselectable, but still announced — the menu keeps its shape. */
  disabled?: boolean;
  /** Destructive, so a kit can colour it as such. */
  danger?: boolean;
  /** Draw a divider above this entry. */
  separatorBefore?: boolean;
  /** What selecting it does. The menu closes first, then this runs. */
  onSelect: () => void;
}

/**
 * The handlers a built-in entry needs, each optional.
 *
 * @public
 */
export interface ContextMenuActions<TRow> {
  /** Copy the selection, or this cell when nothing is selected. */
  onCopy?: (target: ContextMenuTarget<TRow>) => void;
  /** Cut — present only when the host wired `onCellCut`. */
  onCut?: (target: ContextMenuTarget<TRow>) => void;
  /** Sort by a column. */
  onSort?: (columnKey: string, direction: "asc" | "desc") => void;
  /** Toggle a column's pin. */
  onTogglePin?: (columnKey: string) => void;
  /** Hide a column. */
  onHide?: (columnKey: string) => void;
  /** Open the filter UI on a column. */
  onFilter?: (columnKey: string) => void;
}

/** What `contextMenuItems` needs to decide the entries. */
export interface ContextMenuModelOptions<TRow> {
  /** What the menu was opened on. */
  target: ContextMenuTarget<TRow>;
  /** Visible columns, in order. */
  columns: readonly ColumnMetadata<TRow>[];
  /** Label overrides; gaps fall back to English. */
  labels: TableLabels;
  /** Actions to offer. */
  actions: ContextMenuActions<TRow>;
  /** The table's sort, so the direction in force can be marked. */
  sortLevels?: readonly SortLevel[];
  /** Whether the column is currently pinned, for the pin entry's wording. */
  isPinned?: (columnKey: string) => boolean;
  /**
   * The row's pin actions — Pin to top, Pin to bottom, Unpin — offered on a
   * row's or a cell's menu. Each keeps its own `isHidden` and
   * `disabledReason`, so the menu offers exactly what the row's actions do.
   */
  rowPins?: readonly RowAction<TRow>[];
  /**
   * Extra entries from the host. They are appended, with a divider, so a
   * custom action can never be mistaken for a built-in one — and cannot
   * silently take the place of a built-in that moved.
   */
  extra?: (target: ContextMenuTarget<TRow>) => readonly ContextMenuItem[];
}

function columnFor<TRow>(
  columns: readonly ColumnMetadata<TRow>[],
  key: string
): ColumnMetadata<TRow> | undefined {
  return columns.find((column) => column.key === key);
}

/** The entries a header's menu offers for its column. */
function headerItems<TRow>(
  columnKey: string,
  options: ContextMenuModelOptions<TRow>
): ContextMenuItem[] {
  const { actions, labels } = options;
  const column = columnFor(options.columns, columnKey);
  if (!column) return [];
  const items: ContextMenuItem[] = [];
  if (actions.onSort && column.sortable) {
    const sorted = singleSort(options.sortLevels ?? []);
    const inForce = sorted?.key === columnKey ? sorted.dir : undefined;
    items.push(
      {
        key: "sort-asc",
        label: labels.sortAscending ?? BASE_LABELS.sortAscending,
        disabled: inForce === "asc",
        onSelect: () => {
          actions.onSort?.(columnKey, "asc");
        },
      },
      {
        key: "sort-desc",
        label: labels.sortDescending ?? BASE_LABELS.sortDescending,
        disabled: inForce === "desc",
        onSelect: () => {
          actions.onSort?.(columnKey, "desc");
        },
      }
    );
  }
  if (actions.onFilter && column.filter) {
    items.push({
      key: "filter",
      label: labels.filterColumn ?? BASE_LABELS.filterColumn,
      separatorBefore: items.length > 0,
      onSelect: () => {
        actions.onFilter?.(columnKey);
      },
    });
  }
  if (actions.onTogglePin && column.lockPin !== true) {
    items.push({
      key: "pin",
      label: options.isPinned?.(columnKey)
        ? (labels.unpin ?? BASE_LABELS.unpin)
        : (labels.pinStart ?? BASE_LABELS.pinStart),
      separatorBefore: items.length > 0,
      onSelect: () => {
        actions.onTogglePin?.(columnKey);
      },
    });
  }
  if (actions.onHide && column.lockVisibility !== true) {
    items.push({
      key: "hide",
      label: labels.hideColumn ?? BASE_LABELS.hideColumn,
      onSelect: () => {
        actions.onHide?.(columnKey);
      },
    });
  }
  return items;
}

/** The entries a row's or a cell's menu offers for the data under it. */
function dataItems<TRow>(
  target: ContextMenuTarget<TRow>,
  options: ContextMenuModelOptions<TRow>
): ContextMenuItem[] {
  const { actions, labels } = options;
  const items: ContextMenuItem[] = [];
  // A row menu — a right-click on a pinned spacer, or anywhere in the row that
  // is not a cell — names no column, so there is no cell to copy or cut. The
  // entries stay, greyed, rather than acting on data nobody pointed at.
  const addressable = target.kind === "cell";
  if (actions.onCopy) {
    items.push({
      key: "copy",
      label: labels.copyCells ?? ACTION_LABELS.copyCells,
      disabled: !addressable,
      onSelect: () => {
        actions.onCopy?.(target);
      },
    });
  }
  if (actions.onCut) {
    items.push({
      key: "cut",
      label: labels.cutCells ?? ACTION_LABELS.cutCells,
      disabled: !addressable,
      onSelect: () => {
        actions.onCut?.(target);
      },
    });
  }
  if (target.kind === "header") return items;
  const row = target.row;
  const pins = (options.rowPins ?? []).filter(
    (action) => action.isHidden?.(row) !== true
  );
  pins.forEach((action, index) => {
    const reason = action.disabledReason?.(row);
    items.push({
      key: `row-pin:${action.key}`,
      label: action.label,
      disabled:
        (reason !== undefined && reason !== "") ||
        action.isDisabled?.(row) === true,
      separatorBefore: index === 0 && items.length > 0,
      onSelect: () => {
        action.onClick?.(row);
      },
    });
  });
  return items;
}

/**
 * The entries for one target.
 *
 * An empty list means there is no menu to open — which is the answer when
 * every action a target could offer is either unwired or locked, and the
 * reason a caller should check before showing anything.
 *
 * @param options - The target, the columns, the labels and the handlers.
 * @returns The entries, in display order.
 */
export function contextMenuItems<TRow>(
  options: ContextMenuModelOptions<TRow>
): ContextMenuItem[] {
  const { target } = options;
  const built =
    target.kind === "header"
      ? headerItems(target.columnKey, options)
      : dataItems(target, options);
  const extra = options.extra?.(target) ?? [];
  if (extra.length === 0) return built;
  return [
    ...built,
    ...extra.map((item, index) => ({
      ...item,
      separatorBefore: index === 0 ? built.length > 0 : item.separatorBefore,
    })),
  ];
}

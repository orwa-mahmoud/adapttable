/**
 * The props of a grouped table's header, footer and "show more" slots. The
 * grouping features bring this function, so an ungrouped table never loads it.
 */
import type { TableLabels } from "@adapttable/core";
import type {
  ChromeBodySlot,
  GroupCollapseState,
  GroupedTableView,
  GroupHeaderCardSlotProps,
  GroupHeaderRowSlotProps,
  SelectionState,
} from "@adapttable/core/binding";
import { computed, type Signal } from "@angular/core";

import type { Attrs } from "../attrContracts";
import type { ColumnDef } from "../columnDef";

/**
 * What the group headers of one table are made of.
 *
 * @public
 */
export interface GroupHeadersInput<TRow> {
  readonly table: {
    readonly labels: Signal<Required<TableLabels>>;
    readonly cellAttrs: (column: ColumnDef<TRow>) => Attrs;
  };
  readonly grouping: Signal<
    GroupedTableView<TRow, GroupCollapseState> | undefined
  >;
  /** The body in reading order. */
  readonly slots: Signal<readonly ChromeBodySlot<TRow, unknown>[]>;
  readonly columns: Signal<readonly ColumnDef<TRow>[]>;
  readonly selection: { readonly state: Signal<SelectionState> } | undefined;
  readonly leadingCells: Signal<number>;
  readonly showActions: Signal<boolean>;
}

/**
 * Each group entry's row and card props, by entry key.
 *
 * @public
 */
export interface GroupHeaderSlots {
  readonly rows: ReadonlyMap<string, GroupHeaderRowSlotProps<unknown>>;
  readonly cards: ReadonlyMap<string, GroupHeaderCardSlotProps<unknown>>;
}

/**
 * The group header slots' props: `GROUP_HEADER_ROW` on desktop and
 * `GROUP_HEADER_CARD` on phones, keyed by entry key. The grouping features
 * file it.
 *
 * @param options - See {@link GroupHeadersInput}.
 * @returns The props, empty while nothing groups.
 *
 * @public
 */
export function groupHeaders<TRow>(
  options: GroupHeadersInput<TRow>
): Signal<GroupHeaderSlots> {
  const { table } = options;
  const getCellProps = (column: ColumnDef<TRow>) => table.cellAttrs(column);
  return computed(() => {
    const grouping = options.grouping();
    const rows = new Map<string, GroupHeaderRowSlotProps<unknown>>();
    const cards = new Map<string, GroupHeaderCardSlotProps<unknown>>();
    if (!grouping) return { rows, cards };
    const columns = options.columns();
    const labels = table.labels();
    const selection = options.selection?.state() ?? null;
    const onToggleCollapse = (groupKey: string): void => {
      grouping.collapsed.toggle(groupKey);
    };
    for (const slot of options.slots()) {
      if (slot.kind !== "group") continue;
      const shared = {
        entry: slot.entry,
        columns,
        selection,
        labels,
        onToggleCollapse,
        onShowMore: grouping.showMore,
      };
      rows.set(slot.key, {
        ...shared,
        leadingCells: options.leadingCells(),
        showActions: options.showActions(),
        getCellProps,
      });
      cards.set(slot.key, {
        ...shared,
        compact: false,
      });
    }
    return { rows, cards };
  });
}

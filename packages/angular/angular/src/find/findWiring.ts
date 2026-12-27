/**
 * What joins find in table to a table: its state, the shortcut, the scroll to
 * a match, the bar's props and the marks. `findInTable()` brings it with the
 * find state, so a table without find never loads it.
 */
import type { TableLabels } from "@adapttable/core";
import type { FindBarProps, FindInTableState } from "@adapttable/core/binding";
import { computed, type Injector, type Signal } from "@angular/core";

import type { Attrs } from "../attrContracts";
import type { ColumnDef } from "../columnDef";
import type { DataTable } from "../dataTable";
import type { FindInTableImplementation } from "../featureImplementations";
import type { GridFocus } from "../focus/gridFocus";
import type { FindInTableOptions } from "./findInTable";

/**
 * What joins find in table to a table. The table reads it from
 * `FindInTableImplementation`.
 *
 * @public
 */
export interface FindWiring {
  /** The live find state over a table's drawn rows. */
  readonly stateFor: <TRow>(
    implementation: FindInTableImplementation,
    table: DataTable<TRow>,
    options: Pick<
      FindInTableOptions<TRow>,
      "rows" | "urlAdapter" | "urlKey" | "injector"
    >
  ) => Signal<FindInTableState>;
  /** Shortcut, scroll and grid focus for a composed find bar. */
  readonly wireChrome: <TRow>(
    implementation: FindInTableImplementation,
    options: {
      readonly find: Signal<FindInTableState>;
      readonly grid: GridFocus<TRow> | undefined;
      readonly root: () => HTMLElement | null;
      readonly injector: Injector;
    }
  ) => void;
  /** Ask a flat virtual window to render the current match. */
  readonly wireWindow: <TRow>(
    implementation: FindInTableImplementation,
    options: {
      readonly find: Signal<FindInTableState>;
      readonly rows: Signal<readonly TRow[]>;
      readonly table: DataTable<TRow>;
      readonly scrollToRow: (rowIndex: number) => void;
      readonly injector: Injector;
    }
  ) => void;
  /** The find bar's slot props. */
  readonly barFor: (
    find: Signal<FindInTableState>,
    labels: Signal<Required<TableLabels>>
  ) => Signal<FindBarProps>;
  /** Cell attributes with find's marks, for a table no grid paints them on. */
  readonly markedAttrs: <TRow>(
    implementation: FindInTableImplementation,
    table: DataTable<TRow>,
    find: Signal<FindInTableState>
  ) => (column: ColumnDef<TRow>, index: number, col: number) => Attrs;
}

const stateFor: FindWiring["stateFor"] = (implementation, table, options) =>
  implementation.state({
    ...options,
    columns: table.columns,
    firstRowIndex: computed(() => table.windowStart()),
    urlSync: true,
  });

const wireChrome: FindWiring["wireChrome"] = (
  implementation,
  { find, grid, root, injector }
) => {
  implementation.shortcut({
    root,
    openBar: computed(() => find().openBar),
    injector,
  });
  implementation.scroll({
    root,
    current: computed(() => find().current),
    // While the query is typed the grid leaves focus in the find box.
    enabled: computed(() => grid === undefined || find().walk === 0),
    injector,
  });
  if (!grid) return;
  implementation.focus({
    find,
    focusCell: grid.focusCell,
    trackFocus: grid.trackFocus,
    selectRange: grid.selectRange,
    enabled: grid.enabled,
    injector,
  });
};

const wireWindow: FindWiring["wireWindow"] = (
  implementation,
  { find, rows, table, scrollToRow, injector }
) => {
  implementation.windowScroll({
    current: computed(() => find().current),
    rows,
    firstRowIndex: computed(() => table.windowStart()),
    scrollToIndex: () => (index) => {
      scrollToRow(table.windowStart() + index);
    },
    injector,
  });
};

const barFor: FindWiring["barFor"] = (find, labels) =>
  computed(() => ({ find: find(), labels: labels() }));

const markedAttrs: FindWiring["markedAttrs"] =
  (implementation, table, find) => (column, index, col) => {
    const base = table.cellAttrs(column);
    const state = find();
    if (!state.open) return base;
    return implementation.markAttrs(base, state, {
      row: table.windowStart() + index,
      col,
    });
  };

/** Joins find in table to a table. */
export const FIND_WIRING: FindWiring = {
  stateFor,
  wireChrome,
  wireWindow,
  barFor,
  markedAttrs,
};
